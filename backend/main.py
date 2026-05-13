from fastapi import FastAPI, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import Base, engine, SessionLocal
from models import NFCTag

Base.metadata.create_all(bind=engine)

app = FastAPI()

class TagCreate(BaseModel):
    content: str
    tag_type: str = "text"
    operation: str = "read"

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/")
def home():
    return {"message": "NFC backend running"}

@app.post("/tags")
def create_tag(tag: TagCreate, db: Session = Depends(get_db)):
    new_tag = NFCTag(
        content=tag.content,
        tag_type=tag.tag_type,
        operation=tag.operation
    )

    db.add(new_tag)
    db.commit()
    db.refresh(new_tag)

    return new_tag

@app.get("/tags")
def get_tags(db: Session = Depends(get_db)):
    return db.query(NFCTag).order_by(NFCTag.id.desc()).all()