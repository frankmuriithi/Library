from django.contrib import admin
from .models import Profile, UserRole, Scroll, Submission, Like, Message, Suggestion

admin.site.register(Profile)
admin.site.register(UserRole)
admin.site.register(Scroll)
admin.site.register(Submission)
admin.site.register(Like)
admin.site.register(Message)
admin.site.register(Suggestion)
