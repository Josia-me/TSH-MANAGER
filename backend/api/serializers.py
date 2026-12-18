from django.contrib.auth import get_user_model
from django.db import transaction as db_transaction
from rest_framework import serializers
from .models import Category, Transaction

User = get_user_model()

DEFAULT_CATEGORIES = {
    "INCOME": ["Salary", "Freelance", "Investment", "Gift", "Other Income"],
    "EXPENSE": [
        "Food", "Rent", "Transport", "Utilities",
        "Entertainment", "Shopping", "Health", "Other Expense",
    ],
}


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ("username", "email", "full_name", "phone", "password", "password2")

    def validate(self, attrs):
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("password2")
        password = validated_data.pop("password")
        with db_transaction.atomic():
            user = User(**validated_data)
            user.set_password(password)
            user.save()
            Category.objects.bulk_create(
                [
                    Category(user=user, name=name, type=t)
                    for t, names in DEFAULT_CATEGORIES.items()
                    for name in names
                ]
            )
        return user


class UserSerializer(serializers.ModelSerializer):
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id", "username", "email", "full_name", "phone",
            "avatar", "avatar_url", "date_joined",
        )
        read_only_fields = ("id", "username", "date_joined")

    def get_avatar_url(self, obj):
        if not obj.avatar:
            return None
        request = self.context.get("request")
        url = obj.avatar.url
        return request.build_absolute_uri(url) if request else url


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "type", "monthly_budget")
        read_only_fields = ("id",)

    def validate(self, attrs):
        user = self.context["request"].user
        name = attrs.get("name", getattr(self.instance, "name", None))
        type_ = attrs.get("type", getattr(self.instance, "type", None))
        monthly_budget = attrs.get(
            "monthly_budget", getattr(self.instance, "monthly_budget", None)
        )

        qs = Category.objects.filter(user=user, name=name, type=type_)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                "A category with this name and type already exists."
            )

        if type_ == "INCOME" and monthly_budget:
            raise serializers.ValidationError(
                {"monthly_budget": "Monthly budget can only be set for EXPENSE categories."}
            )

        return attrs


class TransactionSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = Transaction
        fields = (
            "id", "category", "category_name", "type", "amount",
            "payment_method", "description", "date", "reference_number",
            "created_at", "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at", "category_name")

    def validate(self, attrs):
        user = self.context["request"].user
        category = attrs.get("category", getattr(self.instance, "category", None))
        type_ = attrs.get("type", getattr(self.instance, "type", None))
        if category and category.user_id != user.id:
            raise serializers.ValidationError({"category": "Invalid category."})
        if category and type_ and category.type != type_:
            raise serializers.ValidationError(
                {"type": f"Transaction type must match category type ({category.type})."}
            )
        return attrs