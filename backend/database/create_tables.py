# Import database engine and Base class
from db import engine, Base

# Import all models so SQLAlchemy knows which tables to create
import models

print("Starting database initialization...")

# Create all tables defined in models.py
Base.metadata.create_all(bind=engine)

print("Database tables created successfully!")
print("Initialization complete.")