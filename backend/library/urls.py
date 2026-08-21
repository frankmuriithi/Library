from django.urls import path
from . import views

urlpatterns = [
    path("health/", views.health),
    # Auth
    path("auth/register/", views.register),
    path("auth/login/", views.login),
    path("auth/me/", views.me),
    # Public
    path("scrolls/", views.list_scrolls),
    path("scrolls/<slug:slug>/", views.get_scroll),
    path("scrolls/read/", views.record_read),
    path("hearts/check/", views.check_heart),
    path("hearts/", views.leave_heart),
    path("suggestions/", views.leave_suggestion),
    # Writer
    path("desk/submit/", views.submit_scroll),
    path("desk/submissions/", views.my_submissions),
    path("desk/conversation/", views.keeper_conversation),
    path("desk/message/", views.send_to_keeper),
    # Keeper
    path("keeper/inbox/", views.keeper_inbox),
    path("keeper/review/", views.review_submission),
    path("keeper/publish/", views.publish_keeper_scroll),
    path("keeper/correspondence/", views.correspondence),
    path("keeper/conversation/", views.conversation_with),
    path("keeper/message/", views.send_to_writer),
    path("keeper/suggestions/", views.suggestion_slips),
    path("keeper/ledger/", views.library_ledger),
]
