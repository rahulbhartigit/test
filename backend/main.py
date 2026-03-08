import logging
from dotenv import load_dotenv
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from handlers.components import (
    get_daily_analytics,
    fetch_channel_recommendations,
    update_recommendation_status_service,
    generate_channel_ideas_service,
    get_channel_data_service,
    get_current_user_service,
    generate_random_channel_ideas_service,
)
from utils.google_auth import router as youtube_auth_router
from starlette.middleware.sessions import SessionMiddleware
from utils.jwt_handler import decode_access_token
from database.db import get_db
load_dotenv()

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="YouTube Growth Intelligence API")

app.add_middleware(
    SessionMiddleware,
    secret_key="super-secret-session-key",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(youtube_auth_router)


#--- TEST ROUTE ---
@app.get("/")
def read_root():
    return {"message": "YouTube Growth Intelligence API is running!"}



#--- GET CURRENT USER INFO ---
@app.get("/me")
def get_current_user(
    payload: dict = Depends(decode_access_token),
    db: Session = Depends(get_db),
):
    """Returns the logged-in user's profile + channel list."""

    return get_current_user_service(db, payload)


#--- FULL CHANNEL DATA ---
@app.get("/channel/{channel_id}")
def get_channel_data(
    channel_id: str,
    payload: dict = Depends(decode_access_token),
    db: Session = Depends(get_db),
):
    """Returns channel info, daily stats, and video overviews for a channel."""
    
    return get_channel_data_service(db, channel_id)



#---RECOMMENDATION GENERATION FORM AI---
@app.post("/generate-ideas/{channel_id}")
def generate_ideas(
    channel_id: str,
    payload: dict = Depends(decode_access_token),
    db: Session = Depends(get_db),
):
    return generate_channel_ideas_service(db, channel_id)



# --- DAILY UPDATES & ANALYTICS ---
@app.get("/analytics/{channel_id}")
def analytics(
    channel_id: str,
    payload: dict = Depends(decode_access_token),
    db: Session = Depends(get_db),
):
    return get_daily_analytics(db, channel_id)



#--- FETCH ALL GENERATED RECOMMENDATION ---
@app.get("/recommendations/{channel_id}")
def get_recommendations(
    channel_id: str,
    payload: dict = Depends(decode_access_token),
    db: Session = Depends(get_db),
):
    """
    Returns all AI video recommendations for a given channel.
    """

    return fetch_channel_recommendations(db, channel_id)


#--- RECOMMENDATION ACKNOWLEDGEMENT BY USER ---
@app.patch("/recommendations/{recommendation_id}/status")
def update_recommendation_status(
    recommendation_id: str,
    status: str,
    payload: dict = Depends(decode_access_token),
    db: Session = Depends(get_db),
):
    """
    Update recommendation status (NEW → ACCEPTED / REJECTED)
    """

    return update_recommendation_status_service(db, recommendation_id, status)

@app.post("/api/ideas/random")
def generate_random_ideas(
    channel_id: str,
    payload: dict = Depends(decode_access_token),
    db: Session = Depends(get_db),
):

    return  generate_random_channel_ideas_service(db, channel_id)

@app.get("/rahul")
def response():
    return {"message":"the is done again"}