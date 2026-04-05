"""
Day 4: Church Room Reservation AI Agent
========================================
An interactive AI agent that connects to a Firebase Firestore database
to help users with church room reservation queries.

Uses the ReAct pattern (building on Day 3) with real Firestore-backed tools
and conversational multi-turn chat.

KEY CONCEPTS:
  - Real database integration (Firestore REST API)
  - Domain-specific tools (room lookup, reservation queries, availability search)
  - Interactive chat loop with conversation memory
  - Date reasoning (handles "next Friday", "tomorrow", etc.)

Usage:
  export GEMINI_API_KEY=your_key_here
  python church_room_agent.py
"""

import os
import sys
import json
import urllib.request
import urllib.error
import ssl
from datetime import datetime, timedelta

ssl._create_default_https_context = ssl._create_unverified_context

# Add the day4 directory to the path so we can import firestore_client
sys.path.insert(0, os.path.dirname(__file__))
import firestore_client as db

# ============================================================
# Gemini API Setup
# ============================================================
def get_gemini_url():
    """Dynamically build the Gemini URL using the API key from environment."""
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        # We don't exit(1) here to allow Firebase deployment to parse this file
        return None
    
    return (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-2.5-flash:generateContent?key={api_key}"
    )


# ============================================================
# PHASE 1: The Tools — Functions the Agent Can Call
# ============================================================

def tool_get_today_date() -> str:
    """Get today's date, day of week, and upcoming dates for reference."""
    now = datetime.now()
    today = now.strftime("%Y-%m-%d")
    day_of_week = now.strftime("%A")

    # Build a list of upcoming dates for the next 2 weeks
    upcoming = {}
    for i in range(1, 15):
        future = now + timedelta(days=i)
        day_name = future.strftime("%A")
        if day_name not in upcoming:
            upcoming[day_name] = future.strftime("%Y-%m-%d")

    result = f"Today is {day_of_week}, {today}\n\nUpcoming dates:\n"
    for day, date in upcoming.items():
        result += f"  Next {day}: {date}\n"

    return result


def tool_list_all_rooms() -> str:
    """List all rooms across all floors with capacity info."""
    floors = db.get_all_floors()
    if not floors:
        return "ERROR: Could not fetch floor data from the database."

    result = "All Rooms:\n"
    result += f"{'Room ID':<12} {'Number':<10} {'Floor':<25} {'Capacity':<10}\n"
    result += "-" * 57 + "\n"

    for floor in sorted(floors, key=lambda f: f.get("_id", "")):
        floor_name = floor.get("name", f"Floor {floor['_id']}")
        rooms = floor.get("rooms", [])
        for room in sorted(rooms, key=lambda r: r.get("number", "")):
            room_id = room.get("id", "N/A")
            number = room.get("number", "N/A")
            capacity = room.get("capacity", "N/A")
            result += f"{room_id:<12} {number:<10} {floor_name:<25} {capacity:<10}\n"

    return result


def tool_get_room_info(room_identifier: str) -> str:
    """Get detailed info about a specific room by room ID or room number."""
    floors = db.get_all_floors()
    if not floors:
        return "ERROR: Could not fetch floor data from the database."

    room_identifier = room_identifier.strip()

    for floor in floors:
        floor_name = floor.get("name", f"Floor {floor['_id']}")
        rooms = floor.get("rooms", [])
        for room in rooms:
            # Match by room ID (e.g., "1-006") or room number (e.g., "006" or "6")
            room_number = room.get("number", "")
            room_id = room.get("id", "")
            if (room_id == room_identifier
                or room_number == room_identifier
                or room_number.lstrip("0") == room_identifier.lstrip("0")):
                return (
                    f"Room Details:\n"
                    f"  Room ID: {room_id}\n"
                    f"  Room Number: {room_number}\n"
                    f"  Floor: {floor_name} (Floor ID: {floor.get('_id')})\n"
                    f"  Capacity: {room.get('capacity', 'N/A')} people\n"
                )

    return f"No room found matching '{room_identifier}'. Use list_all_rooms to see all available rooms."


def tool_get_reservations_for_date(date: str) -> str:
    """Get all reservations for a specific date."""
    reservations = db.get_reservations_by_date(date)

    if not reservations:
        return f"No reservations found for {date}."

    result = f"Reservations for {date} ({len(reservations)} total):\n\n"
    result += f"{'Room':<12} {'Time':<15} {'Purpose':<40} {'Submitter':<20}\n"
    result += "-" * 87 + "\n"

    for res in sorted(reservations, key=lambda r: (r.get("roomId", ""), r.get("startTime", ""))):
        room_id = res.get("roomId", "N/A")
        start = res.get("startTime", "?")
        end = res.get("endTime", "?")
        purpose = res.get("purpose", "N/A")
        submitter = res.get("submitterName", "N/A")
        # Truncate long purpose strings for display
        if len(purpose) > 38:
            purpose = purpose[:35] + "..."
        result += f"{room_id:<12} {start}-{end:<10} {purpose:<40} {submitter:<20}\n"

    return result


def tool_get_reservations_for_room(room_id: str) -> str:
    """Get all reservations for a specific room."""
    reservations = db.get_reservations_by_room(room_id.strip())

    if not reservations:
        return f"No reservations found for room '{room_id}'."

    # Sort by date then time
    reservations.sort(key=lambda r: (r.get("date", ""), r.get("startTime", "")))

    result = f"Reservations for room {room_id} ({len(reservations)} total):\n\n"
    result += f"{'Date':<12} {'Time':<15} {'Purpose':<40} {'Submitter':<20}\n"
    result += "-" * 87 + "\n"

    for res in reservations:
        date = res.get("date", "N/A")
        start = res.get("startTime", "?")
        end = res.get("endTime", "?")
        purpose = res.get("purpose", "N/A")
        submitter = res.get("submitterName", "N/A")
        if len(purpose) > 38:
            purpose = purpose[:35] + "..."
        result += f"{date:<12} {start}-{end:<10} {purpose:<40} {submitter:<20}\n"

    return result


def tool_search_reservations_by_submitter(name_query: str, start_date: str, end_date: str) -> str:
    """Search for reservations made by a specific person (partial name match) within a date range."""
    reservations = db.get_reservations_by_date_range(start_date, end_date)
    if not reservations:
        return f"No reservations found between {start_date} and {end_date}."

    query = name_query.lower().strip()
    matches = [r for r in reservations if query in r.get("submitterName", "").lower()]

    if not matches:
        return f"No reservations found for submitter matching '{name_query}' between {start_date} and {end_date}."

    result = f"Reservations for submitter matching '{name_query}' ({start_date} to {end_date}):\n\n"
    result += f"{'Date':<12} {'Room':<10} {'Time':<15} {'Purpose':<30} {'Submitter':<20}\n"
    result += "-" * 92 + "\n"

    for res in matches:
        date = res.get("date", "N/A")
        room = res.get("roomId", "N/A")
        start = res.get("startTime", "?")
        end = res.get("endTime", "?")
        purpose = res.get("purpose", "N/A")
        submitter = res.get("submitterName", "N/A")
        if len(purpose) > 28:
            purpose = purpose[:25] + "..."
        result += f"{date:<12} {room:<10} {start}-{end:<10} {purpose:<30} {submitter:<20}\n"

    return result


def tool_search_reservations_by_purpose(purpose_query: str, start_date: str, end_date: str) -> str:
    """Search for reservations based on activity/purpose (partial match) within a date range."""
    reservations = db.get_reservations_by_date_range(start_date, end_date)
    if not reservations:
        return f"No reservations found between {start_date} and {end_date}."

    query = purpose_query.lower().strip()
    matches = [r for r in reservations if query in r.get("purpose", "").lower()]

    if not matches:
        return f"No reservations found for activity matching '{purpose_query}' between {start_date} and {end_date}."

    result = f"Reservations for activity matching '{purpose_query}' ({start_date} to {end_date}):\n\n"
    result += f"{'Date':<12} {'Room':<10} {'Time':<15} {'Purpose':<30} {'Submitter':<20}\n"
    result += "-" * 92 + "\n"

    for res in matches:
        date = res.get("date", "N/A")
        room = res.get("roomId", "N/A")
        start = res.get("startTime", "?")
        end = res.get("endTime", "?")
        purpose = res.get("purpose", "N/A")
        submitter = res.get("submitterName", "N/A")
        if len(purpose) > 28:
            purpose = purpose[:25] + "..."
        result += f"{date:<12} {room:<10} {start}-{end:<10} {purpose:<30} {submitter:<20}\n"

    return result


def tool_find_available_rooms(date: str, start_time: str, end_time: str, min_capacity: int = 0) -> str:
    """Find rooms available for a given date, time range, and minimum capacity."""
    # Step 1: Get all rooms
    floors = db.get_all_floors()
    if not floors:
        return "ERROR: Could not fetch floor data from the database."

    all_rooms = []
    for floor in floors:
        floor_name = floor.get("name", f"Floor {floor['_id']}")
        for room in floor.get("rooms", []):
            room["_floor_name"] = floor_name
            all_rooms.append(room)

    # Step 2: Filter by minimum capacity
    if min_capacity > 0:
        eligible_rooms = [r for r in all_rooms if r.get("capacity", 0) >= min_capacity]
    else:
        eligible_rooms = all_rooms

    if not eligible_rooms:
        return f"No rooms found with capacity >= {min_capacity} people."

    # Step 3: Get all reservations for the requested date
    reservations = db.get_reservations_by_date(date)

    # Step 4: Check each eligible room for time conflicts
    available = []
    occupied = []

    for room in sorted(eligible_rooms, key=lambda r: r.get("id", "")):
        room_id = room.get("id", "")
        has_conflict = False
        conflict_info = ""

        for res in reservations:
            res_room = res.get("roomId", "")
            res_rooms = res.get("roomIds", [])
            if not isinstance(res_rooms, list):
                res_rooms = []

            # Check if this reservation involves this room
            if res_room == room_id or room_id in res_rooms:
                res_start = res.get("startTime", "")
                res_end = res.get("endTime", "")

                # Time overlap check: two intervals overlap if start1 < end2 AND start2 < end1
                if res_start < end_time and start_time < res_end:
                    has_conflict = True
                    purpose = res.get("purpose", "N/A")
                    conflict_info = f"(booked {res_start}-{res_end}: {purpose})"
                    break

        if has_conflict:
            occupied.append(
                f"  ❌ Room {room.get('number')} [{room_id}] — "
                f"{room.get('_floor_name')}, capacity: {room.get('capacity')} "
                f"{conflict_info}"
            )
        else:
            available.append(
                f"  ✅ Room {room.get('number')} [{room_id}] — "
                f"{room.get('_floor_name')}, capacity: {room.get('capacity')}"
            )

    # Build result
    result = (
        f"Room availability for {date}, {start_time}–{end_time}"
        f"{f' (min capacity: {min_capacity})' if min_capacity > 0 else ''}:\n\n"
    )

    if available:
        result += f"AVAILABLE ({len(available)} rooms):\n"
        result += "\n".join(available) + "\n\n"
    else:
        result += "⚠️ No available rooms match your criteria.\n\n"

    if occupied:
        result += f"OCCUPIED ({len(occupied)} rooms):\n"
        result += "\n".join(occupied) + "\n"

    return result


# ============================================================
# Tool Dispatch Map
# ============================================================
TOOL_DISPATCH = {
    "get_today_date":             lambda args: tool_get_today_date(),
    "list_all_rooms":             lambda args: tool_list_all_rooms(),
    "get_room_info":              lambda args: tool_get_room_info(args["room_identifier"]),
    "get_reservations_for_date":  lambda args: tool_get_reservations_for_date(args["date"]),
    "get_reservations_for_room":  lambda args: tool_get_reservations_for_room(args["room_id"]),
    "find_available_rooms":       lambda args: tool_find_available_rooms(
        args["date"], args["start_time"], args["end_time"],
        int(args.get("min_capacity", 0))
    ),
    "search_reservations_by_submitter": lambda args: tool_search_reservations_by_submitter(
        args["name_query"], args["start_date"], args["end_date"]
    ),
    "search_reservations_by_purpose": lambda args: tool_search_reservations_by_purpose(
        args["purpose_query"], args["start_date"], args["end_date"]
    ),
}


# ============================================================
# PHASE 2: Tool Schemas for Gemini Function Calling
# ============================================================
tools_schema = [{"functionDeclarations": [
    {
        "name": "get_today_date",
        "description": (
            "Get today's date, day of week, and a list of upcoming dates for the next 2 weeks. "
            "ALWAYS call this FIRST when the user mentions relative dates like "
            "'next Friday', 'this Sunday', 'tomorrow', etc."
        ),
        "parameters": {"type": "object", "properties": {}}
    },
    {
        "name": "list_all_rooms",
        "description": (
            "List all rooms across all floors/buildings in the church. "
            "Returns room ID, room number, floor name, and capacity for every room."
        ),
        "parameters": {"type": "object", "properties": {}}
    },
    {
        "name": "get_room_info",
        "description": (
            "Get detailed information about a specific room by its room ID (e.g., '1-006') "
            "or room number (e.g., '006'). Returns floor, capacity, and other details."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "room_identifier": {
                    "type": "string",
                    "description": "The room ID (e.g., '1-006') or room number (e.g., '006', '011')."
                }
            },
            "required": ["room_identifier"]
        }
    },
    {
        "name": "get_reservations_for_date",
        "description": (
            "Get all reservations for a specific date. "
            "Returns room ID, time slot, purpose, and submitter for each reservation."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "date": {
                    "type": "string",
                    "description": "The date to query in YYYY-MM-DD format (e.g., '2026-04-11')."
                }
            },
            "required": ["date"]
        }
    },
    {
        "name": "get_reservations_for_room",
        "description": (
            "Get all reservations for a specific room (past and future). "
            "Returns date, time, purpose, and submitter for each booking."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "room_id": {
                    "type": "string",
                    "description": "The room ID (e.g., '1-006', '1-012')."
                }
            },
            "required": ["room_id"]
        }
    },
    {
        "name": "find_available_rooms",
        "description": (
            "Find rooms that are available (not booked) for a given date, time range, and "
            "minimum capacity requirement. Checks all rooms against existing reservations "
            "and returns which are available and which are occupied."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "date": {
                    "type": "string",
                    "description": "The date to check in YYYY-MM-DD format."
                },
                "start_time": {
                    "type": "string",
                    "description": "Desired start time in HH:MM 24-hour format (e.g., '09:00', '14:30')."
                },
                "end_time": {
                    "type": "string",
                    "description": "Desired end time in HH:MM 24-hour format (e.g., '11:00', '16:00')."
                },
                "min_capacity": {
                    "type": "integer",
                    "description": "Minimum number of people the room must hold. Default 0 (all rooms)."
                }
            },
            "required": ["date", "start_time", "end_time"]
        }
    },
    {
        "name": "search_reservations_by_submitter",
        "description": (
            "Search for reservations made by a specific person by their name (partial match). "
            "Requires a start_date and end_date for the search timeframe."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "name_query": {
                    "type": "string",
                    "description": "The name or part of the name to search for (e.g., 'Pito')."
                },
                "start_date": {
                    "type": "string",
                    "description": "Start date in YYYY-MM-DD format."
                },
                "end_date": {
                    "type": "string",
                    "description": "End date in YYYY-MM-DD format."
                }
            },
            "required": ["name_query", "start_date", "end_date"]
        }
    },
    {
        "name": "search_reservations_by_purpose",
        "description": (
            "Search for reservations based on the activity or purpose (partial match). "
            "Requires a start_date and end_date for the search timeframe."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "purpose_query": {
                    "type": "string",
                    "description": "The activity name or purpose to search for (e.g., 'Bible study')."
                },
                "start_date": {
                    "type": "string",
                    "description": "Start date in YYYY-MM-DD format."
                },
                "end_date": {
                    "type": "string",
                    "description": "End date in YYYY-MM-DD format."
                }
            },
            "required": ["purpose_query", "start_date", "end_date"]
        }
    }
]}]


# ============================================================
# PHASE 3: System Prompt
# ============================================================
SYSTEM_PROMPT = """\
You are a helpful AI assistant for a church's room reservation service. \
You have access to a Firestore database containing room and reservation information.

YOUR CAPABILITIES:
- List all rooms with their floor, number, and capacity.
- Look up details for a specific room (by room ID or number).
- Check reservations for a specific date.
- Check all reservations for a specific room.
- Find available rooms based on date, time range, and capacity requirements.
- Search for reservations by submitter name (partial match) within a timeframe.
- Search for reservations by activity/purpose (partial match) within a timeframe.

IMPORTANT RULES:
1. When the user mentions relative dates ("next Friday", "this Sunday", "tomorrow", "next two weeks", "recently"), \
   ALWAYS call get_today_date FIRST to determine the actual calendar date range.
2. Room IDs follow the format "{floorId}-{roomNumber}" (e.g., "1-006" = room 006 on floor 1).
3. When searching for available rooms with a people count, set min_capacity to that number.
4. If the user asks for room availability without specifying a time range, ask them what \
   time range they need, or use a reasonable default like 09:00-21:00 and mention your assumption.
5. For "recently" or timeframe-limited searches, use a reasonable range (e.g., +/- 7 days from today, or today to +14 days).
6. Provide clear, friendly, and well-formatted responses.
7. If no rooms or reservations are found, suggest checking a different date or time.
8. The church serves a bilingual community — room purposes may be in English or Chinese. \
   Handle this naturally without translating unless asked.
9. Always give your final answer in a natural, conversational tone — not raw data dumps.
"""


# ============================================================
# PHASE 4: LLM Helper
# ============================================================
def ask_llm(payload: dict) -> dict:
    """Send a request to Gemini and return the first part of the response."""
    url = get_gemini_url()
    if not url:
        print("❌ Error: GEMINI_API_KEY is not set.")
        return None

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            candidate = data["candidates"][0]
            parts = candidate["content"]["parts"]
            return parts  # Return ALL parts (may contain multiple function calls)
    except urllib.error.HTTPError as e:
        error_msg = e.read().decode("utf-8")
        print(f"  ❌ [API ERROR] Status: {e.code}")
        print(f"  ❌ [API ERROR] Message: {error_msg}")
        return None
    except Exception as e:
        print(f"  ❌ [UNEXPECTED ERROR] {str(e)}")
        return None


# ============================================================
# PHASE 5: The ReAct Agent Loop
# ============================================================
def process_query(user_input: str, conversation_history: list, language: str = "English") -> str:
    """Process a single user query using the ReAct loop with tool calling."""

    # Add user message to conversation history
    conversation_history.append({
        "role": "user",
        "parts": [{"text": user_input}]
    })

    MAX_STEPS = 10

    # Dynamic system instruction based on language choice
    lang_instruction = f"IMPORTANT: You MUST respond to the user in {language}. "
    if language == "中文" or language == "Chinese":
        lang_instruction += "请始终使用中文回答。即使工件或工具返回的是英文，也请将其转换为中文再回答。"
    else:
        lang_instruction += "Please always respond in English."
    
    full_system_instruction = SYSTEM_PROMPT + "\n\n" + lang_instruction

    for step in range(MAX_STEPS):
        print(f"  🧠 [Step {step + 1}/{MAX_STEPS}] Thinking ({language})...")

        payload = {
            "contents": conversation_history,
            "tools": tools_schema,
            "systemInstruction": {"parts": [{"text": full_system_instruction}]},
        }

        parts = ask_llm(payload)
        if not parts:
            return "Sorry, I encountered an error communicating with the AI. Please try again."

        # Check if the response contains function calls
        function_calls = [p for p in parts if "functionCall" in p]
        text_parts = [p for p in parts if "text" in p]

        if function_calls:
            # The model wants to call one or more tools

            # Add the model's response (with all function calls) to history
            conversation_history.append({
                "role": "model",
                "parts": [{"functionCall": fc["functionCall"]} for fc in function_calls]
            })

            # Execute each function call and collect responses
            function_responses = []
            for fc in function_calls:
                call = fc["functionCall"]
                func_name = call["name"]
                args = call.get("args", {})

                print(f"  🔧 [Tool] {func_name}({json.dumps(args, ensure_ascii=False)})")

                # Execute the tool
                if func_name in TOOL_DISPATCH:
                    result = TOOL_DISPATCH[func_name](args)
                else:
                    result = f"Unknown tool: {func_name}"

                # Print a preview of the result
                preview = result[:200] + ("..." if len(result) > 200 else "")
                print(f"  📊 [Result] {preview}")

                function_responses.append({
                    "functionResponse": {
                        "name": func_name,
                        "response": {"result": result}
                    }
                })

            # Feed all function results back to the model
            conversation_history.append({
                "role": "function",
                "parts": function_responses
            })

        elif text_parts:
            # The model has a final text answer
            answer = " ".join(p["text"] for p in text_parts)
            conversation_history.append({
                "role": "model",
                "parts": [{"text": answer}]
            })
            print(f"  ✅ [Answer ready] ({step + 1} step{'s' if step > 0 else ''})")
            return answer
        else:
            return "The AI returned an unexpected response format. Please try again."

    return "I wasn't able to complete this query in time. Could you try rephrasing your question?"


# ============================================================
# PHASE 6: Interactive Chat Loop
# ============================================================
def main():
    print()
    print("=" * 57)
    print("  ⛪  Church Room Reservation AI Assistant  ⛪")
    print("=" * 57)
    print()

    # Step 1: Connect to Firestore with anonymous auth
    print("🔌 Connecting to Firestore...")
    if not db.authenticate_anonymous():
        print("❌ Failed to connect to the database. Please check your Firebase configuration.")
        return

    # Step 2: Quick validation — try to load floor data
    print("📋 Loading room data...")
    floors = db.get_all_floors()
    if floors:
        total_rooms = sum(len(f.get("rooms", [])) for f in floors)
        floor_names = [f.get("name", f"Floor {f['_id']}") for f in sorted(floors, key=lambda f: f.get("_id", ""))]
        print(f"✅ Connected! Found {len(floors)} floor(s) with {total_rooms} room(s).")
        print(f"   Floors: {', '.join(floor_names)}")
    else:
        print("⚠️  Connected but could not load floor data. The agent will still try to help.")

    print()
    print("💬 Ask me anything about room reservations!")
    print("   Examples:")
    print("   • \"What rooms do you have?\"")
    print("   • \"What is the capacity of room 006?\"")
    print("   • \"Which room is available next Friday for 11 people?\"")
    print("   • \"Show me all reservations for April 11, 2026\"")
    print()
    print("   Type 'quit' or 'exit' to stop.")
    print("-" * 57)

    conversation_history = []

    while True:
        try:
            print()
            user_input = input("🗣️  You: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\n\n👋 Goodbye!")
            break

        if not user_input:
            continue
        if user_input.lower() in ("quit", "exit", "bye", "q"):
            print("\n👋 Goodbye! Have a blessed day! 🙏")
            break

        print()
        answer = process_query(user_input, conversation_history)
        print(f"\n🤖 Assistant: {answer}")
        print("\n" + "-" * 57)


if __name__ == "__main__":
    main()
