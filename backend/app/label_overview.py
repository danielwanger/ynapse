from fastapi import APIRouter, HTTPException, Query
from httpx import RemoteProtocolError
from db import supabase
from retry_utils import with_retry

router = APIRouter(prefix="/labels", tags=["labels"])


@router.get("/{label_id}/overview")
@with_retry()
def get_label_overview(
    label_id: int,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    direct_only: bool = False,
):
    """
    Alles für die Themenseite in einem Aufruf: Artikel (inkl. aller
    Unterthemen, jeder nur einmal), Quellenanzahl, Artikel pro Monat,
    Anzahl je Unterthema und häufig gemeinsam vergebene Labels.
    Die Logik liegt in der Postgres-Function hub_overview().
    """
    try:
        result = supabase.rpc(
            "hub_overview",
            {
                "p_label_id": label_id,
                "p_page": page,
                "p_page_size": page_size,
                "p_direct_only": direct_only,
            },
        ).execute()
        return result.data
    except RemoteProtocolError:
        # bis zum @with_retry-Decorator durchreichen
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))