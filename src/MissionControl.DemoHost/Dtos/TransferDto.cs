namespace MissionControl.DemoHost.Dtos;

public sealed record UploadSummaryDto(
    long BytesReceived,
    int MessagesReceived,
    string Sha256
);

public sealed record TransferFrameDto(
    string TransferId,

    string Mode,
    string RpcType,
    string Phase,

    int DataBytes,
    int ChunkBytes,
    int PlannedMessages,

    int ServerLimitBytes,

    int? GrpcMessagesWritten,
    int? PayloadBytesWritten,

    int? LastMessageBytes,

    string ExpectedSha256,

    string? GrpcStatus,
    string? Detail,

    UploadSummaryDto? Result,

    bool? Verified
);