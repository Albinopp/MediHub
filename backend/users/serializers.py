from django.contrib.auth.models import User
from rest_framework import serializers
from pathlib import Path
from PIL import Image

from .models import Medicine, CartItem, Prescription


# ==================================================
# REGISTER SERIALIZER
# ==================================================

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["username", "email", "password"]

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"]
        )

        return user


# ==================================================
# MEDICINE SERIALIZER
# ==================================================

class MedicineSerializer(serializers.ModelSerializer):

    class Meta:
        model = Medicine
        fields = "__all__"


# ==================================================
# CART SERIALIZER
# ==================================================

class CartItemSerializer(serializers.ModelSerializer):

    medicine = MedicineSerializer(read_only=True)

    class Meta:
        model = CartItem
        fields = ["id", "medicine", "quantity"]


# ==================================================
# PRESCRIPTION SERIALIZER
# ==================================================

class PrescriptionSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    medicine_name = serializers.CharField(
        source="medicine.name",
        read_only=True
    )

    prescription_file = serializers.FileField(
        write_only=True,
        required=True
    )

    class Meta:
        model = Prescription

        fields = [
            "id",
            "username",
            "medicine",
            "medicine_name",
            "prescription_file",
            "status",
            "approved_quantity",
            "valid_until",
            "admin_remarks",
            "uploaded_at",
            "reviewed_at",
            "reviewed_by",
        ]

        read_only_fields = [
            "id",
            "username",
            "medicine_name",
            "status",
            "approved_quantity",
            "valid_until",
            "admin_remarks",
            "uploaded_at",
            "reviewed_at",
            "reviewed_by",
        ]

    # Prescription file validation
    def validate_prescription_file(self, value):

        allowed_extensions = [
            ".pdf",
            ".jpg",
            ".jpeg",
            ".png"
        ]

        extension = Path(value.name).suffix.lower()

        if extension not in allowed_extensions:
            raise serializers.ValidationError(
                "Only PDF, JPG, JPEG and PNG files are allowed."
            )

        # Maximum file size: 5 MB
        max_size = 5 * 1024 * 1024

        if value.size > max_size:
            raise serializers.ValidationError(
                "Prescription file must not exceed 5 MB."
            )

        if value.size == 0:
            raise serializers.ValidationError(
                "The uploaded file is empty."
            )

        # Basic PDF signature validation
        if extension == ".pdf":
            header = value.read(5)
            value.seek(0)

            if header != b"%PDF-":
                raise serializers.ValidationError(
                    "Invalid PDF file."
                )

        # Image content validation
        else:
            try:
                image = Image.open(value)

                expected_format = (
                    "PNG" if extension == ".png" else "JPEG"
                )

                if image.format != expected_format:
                    raise ValueError("Image format mismatch")

                image.verify()

            except Exception:
                raise serializers.ValidationError(
                    "Invalid prescription image."
                )

            finally:
                value.seek(0)

        return value

    # Medicine validation
    def validate_medicine(self, value):

        if not value.requires_prescription:
            raise serializers.ValidationError(
                "This medicine does not require a prescription."
            )

        return value