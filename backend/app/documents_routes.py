from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from .auth import get_current_user
from .documents import get_registry
from .documents_store import create_document, get_document, list_documents
from .schemas import (
    SaveDocumentRequest,
    SavedDocumentDetail,
    SavedDocumentSummary,
)

router = APIRouter(prefix="/api/documents", tags=["saved-documents"])


@router.post(
    "", response_model=SavedDocumentSummary, status_code=status.HTTP_201_CREATED
)
def save_document(
    request: SaveDocumentRequest, user: dict = Depends(get_current_user)
) -> SavedDocumentSummary:
    registry = get_registry()
    if registry.get(request.document_type) is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unknown document type.",
        )

    form_data = registry.clean_form_data(request.document_type, request.form_data)
    saved = create_document(
        user["id"], request.document_type, request.title, form_data
    )
    return SavedDocumentSummary(**saved)


@router.get("", response_model=list[SavedDocumentSummary])
def list_saved_documents(
    user: dict = Depends(get_current_user),
) -> list[SavedDocumentSummary]:
    return [SavedDocumentSummary(**doc) for doc in list_documents(user["id"])]


@router.get("/{doc_id}", response_model=SavedDocumentDetail)
def get_saved_document(
    doc_id: int, user: dict = Depends(get_current_user)
) -> SavedDocumentDetail:
    doc = get_document(user["id"], doc_id)
    if doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    return SavedDocumentDetail(**doc)
