from sqlalchemy import create_engine
from models import Base
from dotenv import load_dotenv
import os
load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(DATABASE_URL)

# Drop all tables
Base.metadata.drop_all(bind=engine)

# Create tables from models
Base.metadata.create_all(bind=engine)

print("Database schema recreated successfully.")