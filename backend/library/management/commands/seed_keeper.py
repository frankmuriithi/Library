from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.models import User
from library.models import Profile, UserRole


class Command(BaseCommand):
    help = (
        "Promote a user to library Keeper (and optionally staff). "
        "Use after createsuperuser, e.g.:\n"
        "  python manage.py seed_keeper --email you@example.com\n"
        "Does not set or change any password."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--email",
            required=True,
            help="Email/username of the account to make Keeper",
        )
        parser.add_argument(
            "--staff",
            action="store_true",
            help="Also set is_staff=True (Django admin panel access)",
        )

    def handle(self, *args, **options):
        email = (options["email"] or "").strip().lower()
        if not email:
            raise CommandError("--email is required")

        try:
            user = User.objects.get(username=email)
        except User.DoesNotExist:
            try:
                user = User.objects.get(email__iexact=email)
            except User.DoesNotExist:
                raise CommandError(
                    f"No user with email/username {email!r}. "
                    "Create one first with: python manage.py createsuperuser"
                )

        display_name = user.get_full_name() or user.username or "The Keeper"
        try:
            if user.profile.display_name:
                display_name = user.profile.display_name
        except Exception:
            pass
        Profile.objects.update_or_create(
            user=user,
            defaults={"display_name": display_name},
        )
        UserRole.objects.get_or_create(user=user, role=UserRole.ROLE_KEEPER)
        UserRole.objects.get_or_create(user=user, role=UserRole.ROLE_WRITER)

        if options["staff"] and not user.is_staff:
            user.is_staff = True
            user.save(update_fields=["is_staff"])

        self.stdout.write(
            self.style.SUCCESS(
                f"Keeper role granted to {user.email or user.username} "
                f"(is_superuser={user.is_superuser}, is_staff={user.is_staff}). "
                "Password unchanged."
            )
        )
