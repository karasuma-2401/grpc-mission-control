FROM node:24-bookworm-slim AS frontend
WORKDIR /web
COPY web/mission-control-dashboard/package*.json ./
RUN npm ci
COPY web/mission-control-dashboard/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /source
COPY global.json ./
COPY src/MissionControl.Contracts/ src/MissionControl.Contracts/
COPY src/MissionControl.BenchmarkRunner/ src/MissionControl.BenchmarkRunner/
COPY src/MissionControl.DemoHost/ src/MissionControl.DemoHost/
RUN dotnet publish src/MissionControl.DemoHost/MissionControl.DemoHost.csproj \
    -c Release -o /publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app
ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
COPY --from=build /publish ./
COPY --from=frontend /web/dist/ ./wwwroot/
USER $APP_UID
ENTRYPOINT ["dotnet", "MissionControl.DemoHost.dll"]
