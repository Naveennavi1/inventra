from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.routers import auth

from app.database.connection import engine, Base
from app import models

from app.routers import (
    categories,
    products,
    suppliers,
    inventory,
    purchases,
    sales,
    reorder,
    dead_stock,
    batches,
    expiry,
    analytics
)


# --------------------------------
# FASTAPI APPLICATION
# --------------------------------

app = FastAPI(
    title="Inventra API",
    description="Intelligent Supermarket Inventory & Optimization System",
    version="2.0.0"
)


# --------------------------------
# CORS CONFIGURATION
# --------------------------------

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# --------------------------------
# API ROUTERS
# --------------------------------

app.include_router(auth.router)
app.include_router(categories.router)
app.include_router(products.router)
app.include_router(suppliers.router)
app.include_router(inventory.router)
app.include_router(purchases.router)
app.include_router(sales.router)
app.include_router(reorder.router)
app.include_router(dead_stock.router)
app.include_router(batches.router)
app.include_router(expiry.router)
app.include_router(analytics.router)


# --------------------------------
# DATABASE INITIALIZATION
# --------------------------------

@app.on_event("startup")
def create_tables():
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    if inspector.has_table("sales") and "payment_method" not in {
        column["name"] for column in inspector.get_columns("sales")
    }:
        with engine.begin() as connection:
            connection.execute(
                text("ALTER TABLE sales ADD COLUMN payment_method VARCHAR(30)")
            )


# --------------------------------
# ROOT ENDPOINT
# --------------------------------

@app.get("/")
def root():
    return {
        "message": "Welcome to Inventra API",
        "version": "2.0.0",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "Inventra"
    }
