FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /source
COPY global.json ./
COPY src/MissionControl.Contracts/ src/MissionControl.Contracts/
COPY src/MissionControl.DemoService/ src/MissionControl.DemoService/
RUN dotnet publish src/MissionControl.DemoService/MissionControl.DemoService.csproj \
    -c Release -o /publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app
ENV ASPNETCORE_ENVIRONMENT=Production \
    Kestrel__Endpoints__Grpc__Url=http://0.0.0.0:8080 \
    Kestrel__Endpoints__Grpc__Protocols=Http2
EXPOSE 8080
COPY --from=build /publish ./
USER $APP_UID
ENTRYPOINT ["dotnet", "MissionControl.DemoService.dll"]
