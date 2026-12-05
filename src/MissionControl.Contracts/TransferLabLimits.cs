namespace MissionControl.Contracts;

public static class TransferLabLimits
{
    public const int KiB = 1024;

    public const int MiB = 1024 * KiB;

    public const int ServerReceiveLimit =
        4 * MiB;

    public const int ClientSendLimit =
        16 * MiB;

    public const int SmallPayload =
        1 * MiB;

    public const int LargePayload =
        8 * MiB;

    public const int ChunkSize =
        64 * KiB;

    public const int MaxTotalUpload =
        8 * MiB;
}