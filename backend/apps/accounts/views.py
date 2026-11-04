from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import CompanySettings
from .serializers import CompanySettingsSerializer, MeSerializer


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]


class MeView(APIView):
    def get(self, request):
        return Response(MeSerializer(request.user).data)


class CompanySettingsView(generics.RetrieveUpdateAPIView):
    serializer_class = CompanySettingsSerializer

    def get_object(self):
        return CompanySettings.get_solo()
