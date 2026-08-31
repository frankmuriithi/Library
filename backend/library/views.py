import re
from datetime import datetime
from django.utils import timezone
from django.contrib.auth.models import User
from django.db.models import Q, F
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Profile, UserRole, Scroll, Submission, Like, Message, Suggestion
from .serializers import (
    RegisterSerializer,
    ScrollListSerializer,
    ScrollDetailSerializer,
    SubmissionSerializer,
    MessageSerializer,
    SuggestionSerializer,
)


def slugify(title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:60]
    return base or "untitled-scroll"


def to_paragraphs(content: str) -> list:
    return [p.strip() for p in re.split(r"\n\s*\n", content) if p.strip()]


def make_excerpt(content: str) -> str:
    paras = to_paragraphs(content)
    first = paras[0] if paras else ""
    return first[:137] + "…" if len(first) > 140 else first


def unique_slug(title: str) -> str:
    base = slugify(title)
    slug = base
    i = 2
    while Scroll.objects.filter(slug=slug).exists():
        slug = f"{base}-{i}"
        i += 1
    return slug


def is_keeper(user) -> bool:
    if not user or not getattr(user, "is_authenticated", False):
        return False
    # Django superuser is the site admin and acts as library keeper
    if getattr(user, "is_superuser", False):
        return True
    return UserRole.objects.filter(user=user, role=UserRole.ROLE_KEEPER).exists()


def find_keeper():
    role = UserRole.objects.filter(role=UserRole.ROLE_KEEPER).select_related("user").first()
    if role:
        return role.user
    # Fallback: first active superuser
    return User.objects.filter(is_superuser=True, is_active=True).order_by("id").first()


def user_id_str(user) -> str:
    return str(user.id)


# ── Health ────────────────────────────────────────────────────────────

@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"ok": True, "service": "library-of-thoughts"})


# ── Auth ──────────────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    ser = RegisterSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    user = ser.save()
    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "user": {
                "id": str(user.id),
                "email": user.email,
                "display_name": user.profile.display_name,
                "isKeeper": is_keeper(user),
            },
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    # Frontend sends "email"; accept email address OR username (createsuperuser
    # may set username differently from the Email field).
    identifier = (request.data.get("email") or request.data.get("username") or "").strip()
    password = request.data.get("password") or ""
    if not identifier or not password:
        return Response({"detail": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)

    user = None
    # 1) Exact username match (case-sensitive, Django default)
    try:
        user = User.objects.get(username=identifier)
    except User.DoesNotExist:
        pass
    # 2) Username case-insensitive
    if user is None:
        user = User.objects.filter(username__iexact=identifier).first()
    # 3) Email field case-insensitive
    if user is None:
        user = User.objects.filter(email__iexact=identifier).first()

    if user is None or not user.check_password(password):
        return Response({"detail": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)
    if not user.is_active:
        return Response({"detail": "Invalid credentials."}, status=status.HTTP_401_UNAUTHORIZED)
    refresh = RefreshToken.for_user(user)
    return Response(
        {
            "user": {
                "id": str(user.id),
                "email": user.email,
                "display_name": user.profile.display_name,
                "isKeeper": is_keeper(user),
            },
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        }
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    user = request.user
    return Response(
        {
            "id": str(user.id),
            "email": user.email,
            "display_name": user.profile.display_name,
            "isKeeper": is_keeper(user),
        }
    )


# ── Public library ────────────────────────────────────────────────────

@api_view(["GET"])
@permission_classes([AllowAny])
def list_scrolls(request):
    qs = Scroll.objects.all().order_by("created_at")
    return Response(ScrollListSerializer(qs, many=True).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def get_scroll(request, slug):
    try:
        scroll = Scroll.objects.get(slug=slug)
    except Scroll.DoesNotExist:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    # Every open/read of a scroll is counted (anonymous or signed-in).
    Scroll.objects.filter(id=scroll.id).update(reads_count=F("reads_count") + 1)
    scroll.refresh_from_db(fields=["reads_count"])
    return Response(ScrollDetailSerializer(scroll).data)


@api_view(["POST"])
@permission_classes([AllowAny])
def record_read(request):
    """Optional explicit read ping. Accepts scrollId (UUID) or slug."""
    scroll_id = request.data.get("scrollId") or request.data.get("scroll_id")
    slug = request.data.get("slug")
    scroll = None
    if scroll_id:
        try:
            scroll = Scroll.objects.get(id=scroll_id)
        except (Scroll.DoesNotExist, ValueError, TypeError):
            scroll = None
    if scroll is None and slug:
        try:
            scroll = Scroll.objects.get(slug=slug)
        except Scroll.DoesNotExist:
            scroll = None
    if scroll is None:
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    Scroll.objects.filter(id=scroll.id).update(reads_count=F("reads_count") + 1)
    scroll.refresh_from_db(fields=["reads_count"])
    return Response({"ok": True, "reads_count": scroll.reads_count})


@api_view(["GET"])
@permission_classes([AllowAny])
def check_heart(request):
    scroll_id = request.query_params.get("scrollId")
    liker_key = request.query_params.get("likerKey")
    liked = Like.objects.filter(scroll_id=scroll_id, liker_key=liker_key).exists()
    return Response({"liked": liked})


@api_view(["POST"])
@permission_classes([AllowAny])
def leave_heart(request):
    scroll_id = request.data.get("scrollId")
    liker_key = request.data.get("likerKey")
    try:
        scroll = Scroll.objects.get(id=scroll_id)
    except (Scroll.DoesNotExist, ValueError):
        return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
    like, created = Like.objects.get_or_create(scroll=scroll, liker_key=liker_key)
    if created:
        Scroll.objects.filter(id=scroll.id).update(likes_count=F("likes_count") + 1)
        return Response({"liked": True, "already": False})
    return Response({"liked": False, "already": True})


@api_view(["POST"])
@permission_classes([AllowAny])
def leave_suggestion(request):
    topic = (request.data.get("topic") or "").strip()
    reason = (request.data.get("reason") or "").strip() or None
    if not topic or len(topic) > 120:
        return Response({"detail": "Invalid topic."}, status=status.HTTP_400_BAD_REQUEST)
    Suggestion.objects.create(topic=topic, reason=reason)
    return Response({"ok": True})


# ── Writer desk ───────────────────────────────────────────────────────

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def submit_scroll(request):
    title = (request.data.get("title") or "").strip()
    category = (request.data.get("category") or "").strip()
    content = (request.data.get("content") or "").strip()
    if len(title) < 3 or len(content) < 40:
        return Response({"detail": "Title or content too short."}, status=status.HTTP_400_BAD_REQUEST)
    Submission.objects.create(
        author=request.user,
        title=title,
        category=category,
        content=content,
    )
    return Response({"ok": True})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_submissions(request):
    qs = Submission.objects.filter(author=request.user)
    return Response(SubmissionSerializer(qs, many=True).data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def keeper_conversation(request):
    keeper = find_keeper()
    if not keeper:
        return Response({"keeperId": None, "messages": []})
    msgs = Message.objects.filter(
        Q(sender=request.user, recipient=keeper) | Q(sender=keeper, recipient=request.user)
    ).order_by("created_at")
    return Response(
        {
            "keeperId": str(keeper.id),
            "messages": MessageSerializer(msgs, many=True).data,
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def send_to_keeper(request):
    body = (request.data.get("body") or "").strip()
    if not body:
        return Response({"detail": "Empty message."}, status=status.HTTP_400_BAD_REQUEST)
    keeper = find_keeper()
    if not keeper:
        return Response({"detail": "The keeper has not taken up residence yet."}, status=status.HTTP_400_BAD_REQUEST)
    if keeper.id == request.user.id:
        return Response({"detail": "The keeper cannot send letters to themselves here."}, status=status.HTTP_400_BAD_REQUEST)
    Message.objects.create(sender=request.user, recipient=keeper, body=body)
    return Response({"ok": True})


# ── Keeper ────────────────────────────────────────────────────────────

def require_keeper(request):
    if not is_keeper(request.user):
        return Response(
            {"detail": "Only the keeper of the library may pass this door."},
            status=status.HTTP_403_FORBIDDEN,
        )
    return None


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def keeper_inbox(request):
    err = require_keeper(request)
    if err:
        return err
    qs = Submission.objects.all().select_related("author__profile")
    return Response(SubmissionSerializer(qs, many=True).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def review_submission(request):
    err = require_keeper(request)
    if err:
        return err
    sub_id = request.data.get("submissionId")
    decision = request.data.get("decision")
    feedback = (request.data.get("feedback") or "").strip() or None
    if decision not in ("approved", "rejected"):
        return Response({"detail": "Invalid decision."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        sub = Submission.objects.select_related("author__profile").get(id=sub_id)
    except Submission.DoesNotExist:
        return Response({"detail": "That submission could not be found."}, status=status.HTTP_404_NOT_FOUND)
    if sub.status != Submission.STATUS_PENDING:
        return Response({"detail": "This scroll has already been reviewed."}, status=status.HTTP_400_BAD_REQUEST)

    if decision == "approved":
        paragraphs = to_paragraphs(sub.content)
        if not paragraphs:
            return Response({"detail": "The scroll is empty."}, status=status.HTTP_400_BAD_REQUEST)
        slug = unique_slug(sub.title)
        date_label = datetime.now().strftime("%d %B %Y").lstrip("0")
        Scroll.objects.create(
            slug=slug,
            title=sub.title,
            category=sub.category,
            date_label=date_label,
            excerpt=make_excerpt(sub.content),
            content=paragraphs,
            author=sub.author,
            author_name=getattr(getattr(sub.author, "profile", None), "display_name", None) or "A library writer",
        )

    sub.status = decision
    sub.keeper_feedback = feedback
    sub.reviewed_at = timezone.now()
    sub.save()
    return Response({"ok": True})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def publish_keeper_scroll(request):
    err = require_keeper(request)
    if err:
        return err
    title = (request.data.get("title") or "").strip()
    category = (request.data.get("category") or "").strip()
    content = (request.data.get("content") or "").strip()
    if len(title) < 3 or len(content) < 40:
        return Response({"detail": "Title or content too short."}, status=status.HTTP_400_BAD_REQUEST)
    paragraphs = to_paragraphs(content)
    if not paragraphs:
        return Response({"detail": "The scroll is empty."}, status=status.HTTP_400_BAD_REQUEST)
    slug = unique_slug(title)
    date_label = datetime.now().strftime("%d %B %Y").lstrip("0")
    Scroll.objects.create(
        slug=slug,
        title=title,
        category=category,
        date_label=date_label,
        excerpt=make_excerpt(content),
        content=paragraphs,
        author=request.user,
        author_name=request.user.profile.display_name or "The Keeper",
    )
    return Response({"ok": True, "slug": slug})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def correspondence(request):
    err = require_keeper(request)
    if err:
        return err
    msgs = Message.objects.filter(Q(sender=request.user) | Q(recipient=request.user)).order_by("-created_at")
    by_other = {}
    for m in msgs:
        other_id = m.recipient_id if m.sender_id == request.user.id else m.sender_id
        key = str(other_id)
        if key not in by_other:
            by_other[key] = {"lastMessage": m.body, "lastAt": m.created_at.isoformat(), "count": 1}
        else:
            by_other[key]["count"] += 1
    ids = list(by_other.keys())
    profiles = {str(p.user_id): p.display_name for p in Profile.objects.filter(user_id__in=ids)}
    result = [
        {
            "userId": uid,
            "name": profiles.get(uid, "An unknown quill"),
            **by_other[uid],
        }
        for uid in ids
    ]
    return Response(result)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def conversation_with(request):
    err = require_keeper(request)
    if err:
        return err
    user_id = request.query_params.get("userId")
    try:
        other = User.objects.get(id=user_id)
    except (User.DoesNotExist, ValueError):
        return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
    msgs = Message.objects.filter(
        Q(sender=request.user, recipient=other) | Q(sender=other, recipient=request.user)
    ).order_by("created_at")
    return Response(MessageSerializer(msgs, many=True).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def send_to_writer(request):
    err = require_keeper(request)
    if err:
        return err
    user_id = request.data.get("userId")
    body = (request.data.get("body") or "").strip()
    if not body:
        return Response({"detail": "Empty message."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        other = User.objects.get(id=user_id)
    except (User.DoesNotExist, ValueError):
        return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
    Message.objects.create(sender=request.user, recipient=other, body=body)
    return Response({"ok": True})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def suggestion_slips(request):
    err = require_keeper(request)
    if err:
        return err
    qs = Suggestion.objects.all()[:200]
    return Response(SuggestionSerializer(qs, many=True).data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def library_ledger(request):
    err = require_keeper(request)
    if err:
        return err
    qs = Scroll.objects.all().order_by("-reads_count")
    data = [
        {
            "id": str(s.id),
            "title": s.title,
            "category": s.category,
            "author_name": s.author_name,
            "reads_count": s.reads_count,
            "likes_count": s.likes_count,
            "created_at": s.created_at.isoformat(),
        }
        for s in qs
    ]
    return Response(data)
