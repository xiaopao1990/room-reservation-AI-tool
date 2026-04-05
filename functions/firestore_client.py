"""
Day 4: Firestore REST API Client
=================================
Connects to Firebase Firestore using the REST API with anonymous auth.
Read-only operations for the church room reservation database (4CRR).

No external dependencies — uses Python's built-in urllib.
"""

import json
import urllib.request
import urllib.error
import ssl

ssl._create_default_https_context = ssl._create_unverified_context

# ============================================================
# Firebase Configuration
# ============================================================
FIREBASE_API_KEY = "AIzaSyA_j8p0UUTtD6ExnfNGFOQzn-TZiDccsTY"
FIREBASE_PROJECT_ID = "crr-38ff7"
FIRESTORE_DB = "(default)"

# Derived URLs
AUTH_URL = f"https://identitytoolkit.googleapis.com/v1/accounts:signUp?key={FIREBASE_API_KEY}"
FIRESTORE_BASE = (
    f"https://firestore.googleapis.com/v1/projects/{FIREBASE_PROJECT_ID}"
    f"/databases/{FIRESTORE_DB}/documents"
)

# Module-level token storage
_auth_token = None


# ============================================================
# Firestore Value Parser
# ============================================================
def _parse_value(val):
    """Convert a Firestore REST API typed value into a plain Python object.

    Firestore returns every field wrapped in a type key like:
        {"stringValue": "hello"}
        {"integerValue": "42"}
        {"arrayValue": {"values": [...]}}
        {"mapValue": {"fields": {...}}}
    This function recursively unwraps them.
    """
    if "stringValue" in val:
        return val["stringValue"]
    if "integerValue" in val:
        return int(val["integerValue"])
    if "doubleValue" in val:
        return float(val["doubleValue"])
    if "booleanValue" in val:
        return val["booleanValue"]
    if "nullValue" in val:
        return None
    if "timestampValue" in val:
        return val["timestampValue"]
    if "arrayValue" in val:
        return [_parse_value(v) for v in val["arrayValue"].get("values", [])]
    if "mapValue" in val:
        return {k: _parse_value(v) for k, v in val["mapValue"].get("fields", {}).items()}
    # Fallback
    return str(val)


def _parse_document(doc):
    """Parse a full Firestore document into a clean Python dict.

    Adds a special '_id' key with the document ID extracted from 'name'.
    """
    doc_id = doc["name"].split("/")[-1]
    fields = doc.get("fields", {})
    parsed = {"_id": doc_id}
    for key, val in fields.items():
        parsed[key] = _parse_value(val)
    return parsed


# ============================================================
# Authentication
# ============================================================
def authenticate_anonymous():
    """Sign in anonymously via Firebase Auth REST API.

    Returns True on success, False on failure.
    Stores the ID token for subsequent Firestore requests.
    """
    global _auth_token
    body = json.dumps({"returnSecureToken": True}).encode("utf-8")
    req = urllib.request.Request(
        AUTH_URL, data=body, headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            _auth_token = data["idToken"]
            print("✅ [AUTH] Anonymous authentication successful")
            return True
    except urllib.error.HTTPError as e:
        print(f"❌ [AUTH ERROR] {e.read().decode('utf-8')}")
        return False


# ============================================================
# Low-Level Firestore Request
# ============================================================
def _firestore_request(url, method="GET", body=None):
    """Make an authenticated request to the Firestore REST API.

    Automatically re-authenticates on 401 (token expired).
    """
    global _auth_token
    if not _auth_token:
        if not authenticate_anonymous():
            return None

    headers = {
        "Authorization": f"Bearer {_auth_token}",
        "Content-Type": "application/json",
    }
    data = json.dumps(body).encode("utf-8") if body else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)

    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        error_body = e.read().decode("utf-8")
        if e.code == 401:
            print("🔄 [AUTH] Token expired, re-authenticating...")
            if authenticate_anonymous():
                # Retry once with fresh token
                headers["Authorization"] = f"Bearer {_auth_token}"
                req = urllib.request.Request(url, data=data, headers=headers, method=method)
                try:
                    with urllib.request.urlopen(req) as resp:
                        return json.loads(resp.read().decode("utf-8"))
                except urllib.error.HTTPError as e2:
                    print(f"❌ [FIRESTORE ERROR] Retry failed: {e2.read().decode('utf-8')}")
                    return None
        print(f"❌ [FIRESTORE ERROR] {error_body}")
        return None


# ============================================================
# Collection Operations
# ============================================================
def list_documents(collection_id):
    """List all documents in a Firestore collection.

    Returns a list of parsed document dicts, or an empty list on failure.
    """
    url = f"{FIRESTORE_BASE}/{collection_id}"
    result = _firestore_request(url)
    if result and "documents" in result:
        return [_parse_document(doc) for doc in result["documents"]]
    return []


def run_query(collection_id, field_path=None, op=None, value=None, value_type="stringValue"):
    """Run a Firestore structured query with an optional single-field filter.

    Args:
        collection_id: The collection to query (e.g., "reservations").
        field_path: Field to filter on (e.g., "date").
        op: Firestore operator (e.g., "EQUAL", "GREATER_THAN").
        value: The filter value.
        value_type: Firestore value type key (e.g., "stringValue", "integerValue").

    Returns a list of parsed document dicts.
    """
    url = f"{FIRESTORE_BASE}:runQuery"
    query = {
        "structuredQuery": {
            "from": [{"collectionId": collection_id}]
        }
    }

    if field_path and op and value is not None:
        query["structuredQuery"]["where"] = {
            "fieldFilter": {
                "field": {"fieldPath": field_path},
                "op": op,
                "value": {value_type: str(value) if value_type == "stringValue" else value},
            }
        }

    result = _firestore_request(url, method="POST", body=query)
    if result:
        docs = []
        for item in result:
            if "document" in item:
                docs.append(_parse_document(item["document"]))
        return docs
    return []


# ============================================================
# High-Level Data Access Functions
# ============================================================
def get_all_floors():
    """Fetch all floor documents (each containing a 'rooms' array)."""
    return list_documents("floors")


def get_reservations_by_date(date_str):
    """Fetch reservations for a specific date (YYYY-MM-DD format)."""
    return run_query("reservations", "date", "EQUAL", date_str)


def get_reservations_by_room(room_id):
    """Fetch all reservations for a specific room by roomId."""
    return run_query("reservations", "roomId", "EQUAL", room_id)


def get_reservations_by_date_range(start_date, end_date):
    """Fetch reservations within a date range (inclusive on both ends).

    Uses a Firestore composite filter with AND on the 'date' field.
    Dates should be in YYYY-MM-DD format.
    """
    url = f"{FIRESTORE_BASE}:runQuery"
    query = {
        "structuredQuery": {
            "from": [{"collectionId": "reservations"}],
            "where": {
                "compositeFilter": {
                    "op": "AND",
                    "filters": [
                        {
                            "fieldFilter": {
                                "field": {"fieldPath": "date"},
                                "op": "GREATER_THAN_OR_EQUAL",
                                "value": {"stringValue": start_date},
                            }
                        },
                        {
                            "fieldFilter": {
                                "field": {"fieldPath": "date"},
                                "op": "LESS_THAN_OR_EQUAL",
                                "value": {"stringValue": end_date},
                            }
                        },
                    ],
                }
            },
            "orderBy": [{"field": {"fieldPath": "date"}, "direction": "ASCENDING"}],
        }
    }
    result = _firestore_request(url, method="POST", body=query)
    if result:
        docs = []
        for item in result:
            if "document" in item:
                docs.append(_parse_document(item["document"]))
        return docs
    return []


def get_all_reservations():
    """Fetch ALL reservations (no filter). Use with caution on large datasets."""
    return run_query("reservations")
