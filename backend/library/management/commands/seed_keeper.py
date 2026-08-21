from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from library.models import Profile, UserRole


class Command(BaseCommand):
    help = "Create or reset the demo keeper account (keeper@library.local / keeper123)"

    def handle(self, *args, **options):
        email = "keeper@library.local"
        user, created = User.objects.get_or_create(
            username=email,
            defaults={"email": email},
        )
        user.email = email
        user.set_password("keeper123")
        user.save()
        Profile.objects.update_or_create(
            user=user,
            defaults={"display_name": "The Keeper"},
        )
        UserRole.objects.get_or_create(user=user, role=UserRole.ROLE_KEEPER)
        UserRole.objects.get_or_create(user=user, role=UserRole.ROLE_WRITER)
        self.stdout.write(self.style.SUCCESS(
            f"Keeper ready ({'created' if created else 'updated'}): {email} / keeper123"
        ))
