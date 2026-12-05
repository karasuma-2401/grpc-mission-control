targetScope = 'resourceGroup'

@description('Public GHCR image including an immutable tag or digest for DemoService.')
param serviceImage string

@description('Public GHCR image including an immutable tag or digest for DemoHost.')
param hostImage string

param location string = resourceGroup().location

@minLength(2)
@maxLength(16)
param namePrefix string = 'grpc-demo'

@description('Use 0 for scale-to-zero; use 1 during a seminar to avoid cold starts.')
@allowed([0, 1])
param minReplicas int = 0

var serviceName = '${namePrefix}-service'
var hostName = '${namePrefix}-host'

resource environment 'Microsoft.App/managedEnvironments@2026-07-01' = {
  name: '${namePrefix}-env'
  location: location
  properties: {
    // Express environments do not support the HTTP/2 ingress required by gRPC.
    environmentMode: 'WorkloadProfiles'
    workloadProfiles: [
      {
        name: 'Consumption'
        workloadProfileType: 'Consumption'
      }
    ]
    // Stream console logs on demand without provisioning paid log storage.
    appLogsConfiguration: {
      // The API expects null; the CLI's "none" option maps to this value.
      destination: null
    }
  }
}

resource service 'Microsoft.App/containerApps@2025-01-01' = {
  name: serviceName
  location: location
  properties: {
    managedEnvironmentId: environment.id
    workloadProfileName: 'Consumption'
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: false
        targetPort: 8080
        transport: 'http2'
        allowInsecure: false
      }
    }
    template: {
      containers: [
        {
          name: 'demo-service'
          image: serviceImage
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          // HTTP probes use HTTP/1; this port accepts HTTP/2 only.
          probes: [for probeType in ['Startup', 'Liveness', 'Readiness']: {
            type: probeType
            tcpSocket: {
              port: 8080
            }
            periodSeconds: 10
            timeoutSeconds: 3
            failureThreshold: probeType == 'Startup' ? 30 : 3
          }]
        }
      ]
      scale: {
        minReplicas: minReplicas
        // RobotEngine is in memory; replicas must not split robot state.
        maxReplicas: 1
      }
    }
  }
}

resource host 'Microsoft.App/containerApps@2025-01-01' = {
  name: hostName
  location: location
  properties: {
    managedEnvironmentId: environment.id
    workloadProfileName: 'Consumption'
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: true
        targetPort: 8080
        transport: 'auto'
        allowInsecure: false
      }
    }
    template: {
      containers: [
        {
          name: 'demo-host'
          image: hostImage
          env: [
            {
              name: 'Grpc__ServiceUrl'
              // TLS is verified against the managed internal ingress FQDN.
              value: 'https://${service.properties.configuration.ingress.fqdn}'
            }
          ]
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          probes: [for probeType in ['Startup', 'Liveness', 'Readiness']: {
            type: probeType
            httpGet: {
              path: probeType == 'Readiness' ? '/health/ready' : '/health/live'
              port: 8080
              scheme: 'HTTP'
            }
            periodSeconds: 10
            timeoutSeconds: 5
            // Allow the internal service time to wake from zero replicas.
            failureThreshold: probeType == 'Liveness' ? 3 : 30
          }]
        }
      ]
      scale: {
        minReplicas: minReplicas
        // Keeps SignalR sessions and the benchmark gate in one instance.
        maxReplicas: 1
      }
    }
  }
}

output dashboardUrl string = 'https://${host.properties.configuration.ingress.fqdn}'
output serviceFqdn string = service.properties.configuration.ingress.fqdn
output hostAppName string = host.name
output serviceAppName string = service.name
