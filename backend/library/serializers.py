from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from .models import Profile, UserRole, Scroll, Submission, Like, Message, Suggestion


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=6)
    display_name = serializers.CharField(max_length=120)

    def validate_email(self, value):
        if User.objects.filter(username=value.lower()).exists() or User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value.lower()

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        email = validated_data["email"]
        user = User.objects.create_user(
            username=email,
            email=email,
            password=validated_data["password"],
        )
        profile = user.profile
        profile.display_name = validated_data["display_name"]
        profile.save()
        return user


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ["id", "display_name", "created_at"]


class ScrollListSerializer(serializers.ModelSerializer):
    author_id = serializers.SerializerMethodField()

    class Meta:
        model = Scroll
        fields = [
            "id", "slug", "title", "category", "date_label", "excerpt",
            "author_name", "author_id", "reads_count", "likes_count", "created_at",
        ]

    def get_author_id(self, obj):
        return str(obj.author_id) if obj.author_id else None


class ScrollDetailSerializer(serializers.ModelSerializer):
    author_id = serializers.SerializerMethodField()
    content = serializers.JSONField()

    class Meta:
        model = Scroll
        fields = [
            "id", "slug", "title", "category", "date_label", "excerpt", "content",
            "author_name", "author_id", "reads_count", "likes_count", "created_at",
        ]

    def get_author_id(self, obj):
        return str(obj.author_id) if obj.author_id else None


class SubmissionSerializer(serializers.ModelSerializer):
    author_id = serializers.SerializerMethodField()
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Submission
        fields = [
            "id", "author_id", "author_name", "title", "category", "content",
            "status", "keeper_feedback", "created_at", "reviewed_at",
        ]
        read_only_fields = ["status", "keeper_feedback", "reviewed_at"]

    def get_author_id(self, obj):
        return str(obj.author_id)

    def get_author_name(self, obj):
        try:
            return obj.author.profile.display_name
        except Exception:
            return "An unknown quill"


class MessageSerializer(serializers.ModelSerializer):
    sender_id = serializers.SerializerMethodField()
    recipient_id = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = ["id", "sender_id", "recipient_id", "body", "created_at"]

    def get_sender_id(self, obj):
        return str(obj.sender_id)

    def get_recipient_id(self, obj):
        return str(obj.recipient_id)


class SuggestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Suggestion
        fields = ["id", "topic", "reason", "created_at"]
