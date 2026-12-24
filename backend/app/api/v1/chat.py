"""Repository-aware AI chat and conversation history endpoints."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.prompts.repo_context import retrieve_repository_context
from app.ai.providers.base import AIProviderError, ChatMessage
from app.ai.router.provider_router import route_chat_completion
from app.database.session import get_db
from app.models.conversation import AIConversation, AIMessage
from app.models.project import Project
from app.models.repository import Repository
from app.models.user import User
from app.schemas.chat import (
    AIChatRequest,
    AIChatResponse,
    AIConversationResponse,
    AIMessageResponse,
)
from app.security.session import get_current_user, require_authenticated_csrf

router = APIRouter(prefix="/ai", tags=["AI Assistant"])


def _to_conv(c: AIConversation) -> AIConversationResponse:
    return AIConversationResponse(
        id=str(c.id),
        project_id=str(c.project_id),
        repository_id=str(c.repository_id) if c.repository_id else None,
        title=c.title,
        provider_key=c.provider_key,
        model_id=c.model_id,
        created_at=c.created_at,
        updated_at=c.updated_at,
    )


def _to_msg(m: AIMessage) -> AIMessageResponse:
    return AIMessageResponse(
        id=str(m.id),
        conversation_id=str(m.conversation_id),
        role=m.role,
        content=m.content,
        citations=m.citations or [],
        provider_key=m.provider_key,
        model_id=m.model_id,
        created_at=m.created_at,
    )


@router.get(
    "/conversations",
    response_model=list[AIConversationResponse],
    summary="List user's AI conversations",
)
def list_conversations(
    project_id: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AIConversationResponse]:
    stmt = (
        select(AIConversation)
        .where(AIConversation.owner_id == user.id)
        .order_by(AIConversation.updated_at.desc())
    )
    if project_id:
        try:
            stmt = stmt.where(AIConversation.project_id == uuid.UUID(project_id))
        except ValueError:
            return []
    return [_to_conv(c) for c in db.scalars(stmt).all()]


@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=list[AIMessageResponse],
    summary="Get messages for an owned conversation",
)
def list_conversation_messages(
    conversation_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AIMessageResponse]:
    try:
        cid = uuid.UUID(conversation_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.") from exc

    conv = db.scalar(
        select(AIConversation).where(AIConversation.id == cid, AIConversation.owner_id == user.id)
    )
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")

    msgs = db.scalars(
        select(AIMessage)
        .where(AIMessage.conversation_id == conv.id)
        .order_by(AIMessage.created_at.asc())
    ).all()
    return [_to_msg(m) for m in msgs]


@router.post(
    "/chat",
    response_model=AIChatResponse,
    summary="Send a repository-aware question to the configured AI provider",
)
async def chat_with_repository(
    payload: AIChatRequest,
    user: User = Depends(require_authenticated_csrf),
    db: Session = Depends(get_db),
) -> AIChatResponse:
    try:
        pid = uuid.UUID(payload.project_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid project_id.") from exc

    project = db.scalar(
        select(Project).where(Project.id == pid, Project.owner_id == user.id)
    )
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")

    repo: Repository | None = None
    if payload.repository_id:
        try:
            rid = uuid.UUID(payload.repository_id)
            repo = db.scalar(
                select(Repository).where(
                    Repository.id == rid,
                    Repository.owner_id == user.id,
                    Repository.project_id == project.id,
                )
            )
        except ValueError:
            repo = None
    else:
        repo = db.scalar(
            select(Repository)
            .where(Repository.project_id == project.id, Repository.owner_id == user.id)
            .order_by(Repository.created_at.desc())
        )

    conv: AIConversation | None = None
    if payload.conversation_id:
        try:
            cid = uuid.UUID(payload.conversation_id)
            conv = db.scalar(
                select(AIConversation).where(
                    AIConversation.id == cid,
                    AIConversation.owner_id == user.id,
                )
            )
        except ValueError:
            conv = None
        if conv is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    else:
        conv = AIConversation(
            owner_id=user.id,
            project_id=project.id,
            repository_id=repo.id if repo else None,
            title=payload.message.strip()[:80],
            provider_key=payload.provider_key,
            model_id=payload.model_id,
        )
        db.add(conv)
        db.flush()

    citations = []
    context_text = "No uploaded repository is attached to this project yet."
    if repo is not None:
        context_text, citation_objs = retrieve_repository_context(db, repo, payload.message)
        citations = [c.to_dict() for c in citation_objs]

    history_rows = db.scalars(
        select(AIMessage)
        .where(AIMessage.conversation_id == conv.id)
        .order_by(AIMessage.created_at.asc())
    ).all()[-8:]

    llm_messages: list[ChatMessage] = [
        ChatMessage(
            role="system",
            content=(
                "You are CodeVision, an expert software intelligence assistant. "
                "Answer ONLY using the provided repository context when discussing project code, "
                "and cite exact file paths and line numbers. Never fabricate files or functions.\n\n"
                f"{context_text}"
            ),
        )
    ]
    for h in history_rows:
        llm_messages.append(ChatMessage(role=h.role, content=h.content))
    llm_messages.append(ChatMessage(role="user", content=payload.message.strip()))

    try:
        completion = await route_chat_completion(
            db,
            messages=llm_messages,
            preferred_provider=payload.provider_key,
            preferred_model=payload.model_id,
        )
    except AIProviderError as exc:
        db.rollback()
        raise HTTPException(
            status_code=exc.status_code or status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    user_msg = AIMessage(
        conversation_id=conv.id,
        role="user",
        content=payload.message.strip(),
        citations=[],
    )
    assistant_msg = AIMessage(
        conversation_id=conv.id,
        role="assistant",
        content=completion.content,
        citations=citations,
        provider_key=completion.provider_key,
        model_id=completion.model,
    )
    conv.provider_key = completion.provider_key
    conv.model_id = completion.model

    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(conv)
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return AIChatResponse(
        conversation=_to_conv(conv),
        user_message=_to_msg(user_msg),
        assistant_message=_to_msg(assistant_msg),
    )
