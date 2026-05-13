from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from database import Base

class NFCTag(Base):
    __tablename__ = "nfc_tags"

    id = Column(Integer, primary_key=True, index=True)
    content = Column(String, nullable=False)
    tag_type = Column(String, default="text")
    operation = Column(String, default="read")
    created_at = Column(DateTime, default=datetime.utcnow)