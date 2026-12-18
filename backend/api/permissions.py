from rest_framework.permissions import BasePermission

class IsOwner(BasePermission):
    """Users can only access their own objects."""
    def has_object_permission(self, request, view, obj):
        return getattr(obj, "user_id", None) == request.user.id