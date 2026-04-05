from firebase_functions import https_fn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List
import os
import sys

# Add current directory to path for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import firestore_client as db
import church_room_agent as agent
from mangum import Mangum

@https_fn.on_request(secrets=["GEMINI_API_KEY"])
def chat_api(req: https_fn.Request) -> https_fn.Response:
    """The Cloud Function entry point that handles API requests."""
    
    # Handle CORS manually for the Cloud Function
    if req.method == "OPTIONS":
        headers = {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Max-Age": "3600",
        }
        return https_fn.Response("", status=204, headers=headers)

    # Set CORS headers for the main request
    headers = {"Access-Control-Allow-Origin": "*"}

    try:
        # Ensure Firestore authentication is active
        db.authenticate_anonymous()

        # Parse the JSON request body
        request_json = req.get_json(silent=True)
        if not request_json:
            return https_fn.Response("Missing JSON body", status=400, headers=headers)

        message = request_json.get("message")
        history = request_json.get("history", [])
        language = request_json.get("language", "English")

        if not message:
            return https_fn.Response("Missing 'message' field", status=400, headers=headers)

        # Run the agent logic
        answer = agent.process_query(message, history, language)
        
        # Return the response as JSON
        response_data = {
            "answer": answer,
            "history": history
        }
        
        import json
        return https_fn.Response(
            json.dumps(response_data),
            status=200,
            headers=headers,
            mimetype="application/json"
        )

    except Exception as e:
        print(f"Error in chat_api: {e}")
        return https_fn.Response(str(e), status=500, headers=headers)
