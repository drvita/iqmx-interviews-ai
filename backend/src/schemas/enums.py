from enum import Enum


class InterviewStatus(str, Enum):
    PENDING = "pending"
    ACTIVE = "active"
    COMPLETED = "completed"
    EXPIRED = "expired"
    REJECTED = "rejected"
    SCREENING_ERROR = "screening_error"

class MessageRole(str, Enum):
    HUMAN = "human"
    AI = "ai"

