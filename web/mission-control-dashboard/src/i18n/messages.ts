import type { LocalizedText } from "./types";

export const messages = {
  // Shell, header, navigation, accessibility
  "app.tagline": [
    "Cẩm nang tương tác về gRPC trong .NET",
    "An interactive guide to gRPC in .NET",
  ],
  "app.skipToContent": ["Chuyển đến nội dung chính", "Skip to main content"],
  "app.navAria": ["Điều hướng khóa học", "Course navigation"],
  "app.menuOpen": ["Mở danh mục bài học", "Open lesson menu"],
  "app.menuClose": ["Đóng danh mục bài học", "Close lesson menu"],
  "app.menuLabel": ["Danh mục", "Menu"],
  "app.presentationEnter": ["Chế độ trình chiếu", "Presentation Mode"],
  "app.presentationExit": ["Thoát trình chiếu", "Exit Presentation"],
  "app.sidebarFooter": [
    "SE310 · Phòng thí nghiệm .NET",
    "SE310 · .NET Learning Lab",
  ],
  "app.langGroupAria": ["Chọn ngôn ngữ hiển thị", "Select display language"],
  "app.langVi": ["Tiếng Việt", "Vietnamese"],
  "app.langEn": ["Tiếng Anh", "English"],
  "app.themeLight": ["Giao diện sáng", "Light Mode"],
  "app.themeDark": ["Giao diện tối", "Dark Mode"],
  "app.switchToDark": ["Chuyển sang giao diện tối", "Switch to Dark Mode"],
  "app.switchToLight": ["Chuyển sang giao diện sáng", "Switch to Light Mode"],

  // Navigation groups & items
  "nav.group.start": ["01 / BẮT ĐẦU", "01 / GET STARTED"],
  "nav.group.comm": ["02 / GIAO TIẾP", "02 / COMMUNICATION"],
  "nav.group.exp": ["03 / THÍ NGHIỆM", "03 / EXPERIMENTS"],
  "nav.home": ["Tổng quan", "Overview"],
  "nav.protobuf": ["Khám phá Protobuf", "Protobuf Inspector"],
  "nav.unary": ["Unary RPC", "Unary RPC"],
  "nav.serverStreaming": ["Server Streaming", "Server Streaming"],
  "nav.clientStreaming": ["Client Streaming", "Client Streaming"],
  "nav.bidirectional": ["Bidirectional Streaming", "Bidirectional Streaming"],
  "nav.dataTransfer": ["Thí nghiệm truyền dữ liệu", "Data Transfer Lab"],
  "nav.performance": ["Thí nghiệm hiệu năng", "Performance Lab"],

  // Common labels & actions
  "common.clear": ["Xóa", "Clear"],
  "common.cancel": ["Hủy", "Cancel"],
  "common.ready": ["Sẵn sàng", "Ready"],
  "common.connecting": ["Đang kết nối...", "Connecting..."],
  "common.running": ["Đang chạy...", "Running..."],
  "common.failed": ["Thất bại", "Failed"],
  "common.completed": ["Hoàn thành", "Completed"],
  "common.cancelled": ["Đã hủy", "Cancelled"],
  "common.yes": ["Có", "Yes"],
  "common.no": ["Không", "No"],
  "common.notRun": ["Chưa chạy", "Not run"],
  "common.howItWorks": ["NGUYÊN LÝ HOẠT ĐỘNG", "HOW IT WORKS"],
  "common.keyTakeaway": ["ĐIỂM CẦN NHỚ", "KEY TAKEAWAY"],
  "common.protobufContract": ["HỢP ĐỒNG PROTOBUF", "PROTOBUF CONTRACT"],
  "common.tryThis": ["THỬ NGHIỆM NHANH", "TRY THIS"],
  "common.architecture": ["KIẾN TRÚC", "ARCHITECTURE"],
  "common.technicalDetails": [
    "Chi tiết kỹ thuật gốc",
    "Original technical details",
  ],
  "common.unknownError": [
    "Đã xảy ra lỗi không xác định.",
    "An unknown error occurred.",
  ],
  "common.request": ["Yêu cầu", "Request"],
  "common.response": ["Phản hồi", "Response"],
  "common.messages": ["thông điệp", "message(s)"],
  "common.observedAt": ["Ghi nhận lúc", "Observed at"],

  // Home page
  "home.eyebrow": [
    "SE310 / CẨM NANG KỸ THUẬT TƯƠNG TÁC",
    "SE310 / THE ENGINEERING HANDBOOK",
  ],
  "home.heroTitleLine1": ["Hiểu rõ gRPC,", "Understand gRPC,"],
  "home.heroTitleLine2": ["qua từng thông điệp.", "one message at a time."],
  "home.heroDescription": [
    "Không gian học tập tương tác về gRPC trong .NET. Khám phá bốn mô hình giao tiếp, điều khiển robot theo thời gian thực, thí nghiệm truyền dữ liệu lớn và đo hiệu năng bằng dữ liệu thật.",
    "An interactive engineering handbook for gRPC in .NET. Explore all four communication patterns, control a live robot simulation, test large payload transfers, and benchmark real workloads.",
  ],
  "home.ctaStart": ["Bắt đầu khám phá →", "Start exploring →"],
  "home.ctaProtobuf": ["Khám phá Protobuf", "Explore Protobuf"],
  "home.sceneRequest": ["Luồng yêu cầu (Request)", "Request messages"],
  "home.sceneResponse": ["Luồng phản hồi (Response)", "Response messages"],
  "home.sceneFootnote": [
    "Tổng quan kiến trúc · Native gRPC giữa hai ứng dụng .NET",
    "Architecture overview · Native gRPC between .NET apps",
  ],
  "home.conceptsEyebrow": ["01 / KHÁI NIỆM CỐT LÕI", "01 / CORE CONCEPTS"],
  "home.conceptsTitle": [
    "Bốn mô hình giao tiếp gRPC",
    "Four ways to communicate",
  ],
  "home.chapterLabel": ["CHƯƠNG {number}", "CHAPTER {number}"],
  "home.exploreChapter": ["Mở bài học →", "Explore chapter →"],
  "home.course.unary": [
    "Một yêu cầu gửi đi, một phản hồi trả về.",
    "One request message, one response message.",
  ],
  "home.course.server": [
    "Một yêu cầu mở luồng, server trả nhiều phản hồi liên tục.",
    "One request opens a stream of continuous responses.",
  ],
  "home.course.client": [
    "Client gửi nhiều thông điệp, server trả một kết quả tổng hợp.",
    "Client streams many messages, server returns one result.",
  ],
  "home.course.bidi": [
    "Client và server trao đổi song công độc lập trên cùng một cuộc gọi.",
    "Client and server stream independently on one duplex call.",
  ],
  "home.experimentsEyebrow": [
    "02 / THÍ NGHIỆM KỸ THUẬT",
    "02 / ENGINEERING EXPERIMENTS",
  ],
  "home.experimentsTitle": [
    "Học qua thực nghiệm thật",
    "Learn by experimenting",
  ],
  "home.exp01Tag": ["THÍ NGHIỆM 01", "EXPERIMENT 01"],
  "home.exp01Title": ["Thí nghiệm truyền dữ liệu", "Data Transfer Lab"],
  "home.exp01Desc": [
    "Tái hiện lỗi ResourceExhausted ở giới hạn 4 MiB mỗi thông điệp và kiểm chứng giải pháp chia nhỏ bằng Client Streaming cùng SHA-256.",
    "Reproduce ResourceExhausted on the 4 MiB per-message limit and verify chunked Client Streaming with SHA-256 integrity checks.",
  ],
  "home.exp01Cta": ["Chạy thí nghiệm →", "Run experiment →"],
  "home.exp02Tag": ["THÍ NGHIỆM 02", "EXPERIMENT 02"],
  "home.exp02Title": ["Thí nghiệm hiệu năng", "Performance Lab"],
  "home.exp02Desc": [
    "So sánh REST/JSON và gRPC/Protobuf trên cùng tập dữ liệu, cùng server HTTP/2 + TLS với phân phối độ trễ ECDF và kích thước phản hồi.",
    "Compare REST/JSON and gRPC/Protobuf on the same dataset and HTTP/2 + TLS server with ECDF latency distributions and payload sizes.",
  ],
  "home.exp02Cta": ["Chạy benchmark →", "Run benchmark →"],
  "home.footer": [
    "gRPC Mission Control · SE310 · Xây dựng với ASP.NET Core, React và Tailwind CSS.",
    "gRPC Mission Control · SE310 · Built with ASP.NET Core, React, and Tailwind CSS.",
  ],

  // Protobuf Inspector
  "protobuf.title": ["Bên trong một thông điệp Protobuf", "Inside a Protobuf message"],
  "protobuf.description": [
    "Khám phá cách số hiệu trường (field number), wire type, độ dài varint và chuỗi UTF-8 được tuần tự hóa thành từng byte nhị phân.",
    "Inspect how field numbers, wire types, varint lengths, and UTF-8 strings are serialized into compact binary bytes.",
  ],
  "protobuf.presetsLabel": ["Mẫu nhanh:", "Quick samples:"],
  "protobuf.presetEmpty": ["Chuỗi rỗng", "Empty string"],
  "protobuf.jsonCard": ["Ví dụ JSON tương đương", "JSON example"],
  "protobuf.protoCard": ["Thông điệp Protobuf", "Protobuf message"],
  "protobuf.bytesUnit": ["{count} B", "{count} B"],
  "protobuf.wireTitle": ["Kiểm tra định dạng byte (Wire format)", "Inspect the wire format"],
  "protobuf.wireHint": [
    "Chọn một nhóm byte bên dưới để xem chi tiết cấu trúc mã hóa.",
    "Select a byte group below to highlight its wire-encoding details.",
  ],
  "protobuf.group.tag": ["Thẻ trường (Field tag)", "Field tag"],
  "protobuf.group.length": ["Tiền tố độ dài (Length prefix)", "Length prefix"],
  "protobuf.group.payload": ["Dữ liệu UTF-8 (Payload)", "UTF-8 payload"],
  "protobuf.detail.tag": [
    "Field 1 dịch trái 3 bit kết hợp wire type 2 (length-delimited): (1 << 3) | 2 = 10 (0x0A).",
    "Field 1 shifted left by 3 bits plus wire type 2 (length-delimited): (1 << 3) | 2 = 10 (0x0A).",
  ],
  "protobuf.detail.length": [
    "Độ dài chuỗi UTF-8 ({count} byte) được mã hóa bằng varint để đọc chính xác biên thông điệp.",
    "UTF-8 byte length ({count} bytes) encoded as a varint so the decoder knows the exact payload boundary.",
  ],
  "protobuf.detail.payload": [
    "Các byte UTF-8 thô của giá trị chuỗi. Ký tự tiếng Việt có dấu có thể chiếm 2–3 byte.",
    "Raw UTF-8 bytes of the string value. Accented Unicode characters can occupy 2–3 bytes each.",
  ],
  "protobuf.detail.omitted": [
    "Trong proto3, chuỗi rỗng là giá trị mặc định (implicit presence) nên toàn bộ trường được lược bỏ: 0 byte.",
    "In proto3, an empty string is the default value (implicit presence), so the entire field is omitted: 0 bytes.",
  ],
  "protobuf.byteTooltip": ["Thập phân: {dec} · Nhị phân: {bin}", "Decimal: {dec} · Binary: {bin}"],
  "protobuf.omitted": ["Trường được lược bỏ (0 byte)", "Field omitted (0 bytes)"],
  "protobuf.localNotice": [
    "Bộ mã hóa minh họa chạy cục bộ cho đúng schema RobotRequest. Các byte này không được bắt từ kết nối mạng.",
    "Local educational encoder for this specific RobotRequest schema. These bytes are not captured from a network connection.",
  ],
  "protobuf.contractTitle": ["Hợp đồng Protobuf", "Protobuf contract"],
  "protobuf.contractNote": [
    "Field number 1, wire type 2. Chuỗi được mã hóa bằng UTF-8 và đi kèm tiền tố độ dài dạng varint.",
    "Field number 1, wire type 2. Strings use UTF-8 encoding preceded by a varint length prefix.",
  ],
  "protobuf.jsonTitle": ["Biểu diễn JSON minh họa", "Equivalent JSON example"],
  "protobuf.jsonNote": [
    "JSON lưu cả tên trường dưới dạng văn bản. Đây chỉ là payload JSON minh họa, chưa gồm tiêu đề HTTP.",
    "JSON repeats field names as text. This shows the illustrative JSON payload only, excluding HTTP headers.",
  ],

  // Shared RpcScene & Live Visuals
  "scene.clientTitle": ["DemoHost", "DemoHost"],
  "scene.clientSub": [".NET Client", ".NET Client"],
  "scene.serverTitle": ["DemoService", "DemoService"],
  "scene.serverSub": ["gRPC Server", "gRPC Server"],
  "scene.protocolBadge": ["HTTP/2 · Protobuf", "HTTP/2 · Protobuf"],
  "scene.captionLive": [
    "Minh họa ở tầng ứng dụng, không phải bắt gói tin mạng.",
    "Application-level visualization. Not a network packet capture.",
  ],
  "scene.captionLiveCoalesced": [
    "Minh họa ở tầng ứng dụng (chỉ hiển thị các sự kiện quan sát gần nhất, không phải bắt gói tin mạng).",
    "Application-level visualization (shows latest observed events, not a network packet capture).",
  ],
  "scene.captionGuided": [
    "Minh họa hướng dẫn theo bước — không thực hiện cuộc gọi gRPC thật.",
    "Guided step-by-step illustration — no live gRPC call is executed.",
  ],
  "scene.badgeGuided": ["Minh họa hướng dẫn", "Guided illustration"],
  "scene.badgeLive": ["Trực tiếp từ DemoHost", "Live from DemoHost"],
  "scene.legendRequest": ["Yêu cầu", "Request"],
  "scene.legendResponse": ["Phản hồi", "Response"],
  "scene.legendAck": ["Xác nhận (ACK)", "ACK"],
  "scene.legendError": ["Bị từ chối / Lỗi", "Rejected / Error"],
  "scene.halfClosed": ["Đã đóng chiều gửi", "Request half-closed"],
  "scene.limitBarrier": ["Giới hạn 4 MiB", "4 MiB limit"],
  "scene.processing": ["Đang xử lý...", "Processing..."],
  "scene.pauseVisuals": ["Tạm dừng minh họa", "Pause visuals"],
  "scene.resumeVisuals": ["Tiếp tục minh họa", "Resume visuals"],
  "scene.visualsPausedHint": [
    "Đang tạm dừng hiệu ứng hình ảnh; luồng gRPC và bộ đếm thật vẫn tiếp tục cập nhật.",
    "Visual animation paused; the live gRPC stream and real counters keep updating.",
  ],

  // Guided Learning Player
  "guided.title": ["Hành trình của một thông điệp", "The journey of a message"],
  "guided.stepCounter": ["Bước {current} / {total}", "Step {current} / {total}"],
  "guided.timelineAria": ["Dòng thời gian các bước học", "Lesson step timeline"],
  "guided.stepAria": ["Bước {index}: {title}", "Step {index}: {title}"],
  "guided.prev": ["Quay lại", "Previous"],
  "guided.next": ["Bước tiếp theo", "Next step"],
  "guided.restart": ["Xem từ đầu", "Restart"],
  "guided.play": ["Phát minh họa", "Play"],
  "guided.pause": ["Tạm dừng minh họa", "Pause"],
  "guided.replay": ["Phát lại bước", "Replay"],
  "guided.speedAria": ["Tốc độ phát minh họa", "Illustration playback speed"],
  "guided.speedLabel": ["Tốc độ", "Speed"],
  "guided.codeLabel": ["MÃ NGUỒN MINH HỌA (.NET / PROTO)", "ILLUSTRATIVE CODE (.NET / PROTO)"],
  "guided.notice": [
    "Chỉ là minh họa hướng dẫn (bộ đếm và thông điệp mang tính giáo dục). Không thực hiện RPC thật.",
    "Guided illustration only (educational counters and messages). No live RPC is executed.",
  ],
  "guided.reducedMotionNotice": [
    "Đang áp dụng chế độ giảm chuyển động: hiển thị trạng thái tĩnh rõ ràng cho từng bước.",
    "Reduced motion enabled: showing clear static stage states for each step.",
  ],
  "guided.shortcuts": [
    "Phím tắt khi chọn khung bài học: ← / → chuyển bước · Space phát/tạm dừng · R phát lại bước.",
    "Shortcuts when focused: ← / → switch steps · Space play/pause · R replay step.",
  ],
  "guided.requestLane": ["Chiều yêu cầu (Request)", "Request direction"],
  "guided.responseLane": ["Chiều phản hồi (Response)", "Response direction"],

  // Warehouse Map & Robot Snapshot
  "robot.snapshotTitle": ["Trạng thái Robot (Snapshot)", "Robot Snapshot"],
  "robot.serverData": ["Dữ liệu từ server", "Server data"],
  "robot.noSnapshot": ["Chưa nhận snapshot nào", "No snapshot received"],
  "robot.id": ["Mã robot", "Robot ID"],
  "robot.robot": ["Robot", "Robot"],
  "robot.status": ["Trạng thái", "Status"],
  "robot.position": ["Tọa độ", "Position"],
  "robot.battery": ["Pin", "Battery"],
  "robot.speed": ["Tốc độ", "Speed"],
  "robot.sequence": ["Số thứ tự trạng thái", "State sequence"],
  "robot.sequenceShort": ["Thứ tự", "Sequence"],
  "warehouse.title": ["Mô phỏng kho hàng", "Warehouse Simulation"],
  "warehouse.captionPrefix": ["KHO HÀNG · {robotId}", "WAREHOUSE · {robotId}"],
  "warehouse.liveState": ["Trạng thái trực tiếp", "Live observed state"],
  "warehouse.lastState": ["Trạng thái ghi nhận gần nhất", "Last observed state"],
  "warehouse.noTelemetry": ["Chưa có telemetry", "No telemetry"],
  "warehouse.startWaypoint": ["BẮT ĐẦU", "START"],
  "warehouse.destWaypoint": ["ĐÍCH", "DESTINATION"],
  "warehouse.ariaRobot": [
    "Bản đồ kho hàng, Robot {robotId} tại tọa độ {coords}, trạng thái {status}",
    "Warehouse map, Robot {robotId} at coordinates {coords}, status {status}",
  ],
  "warehouse.ariaEmpty": [
    "Bản đồ kho hàng chưa có dữ liệu robot",
    "Warehouse map without observed robot data",
  ],

  // Unary Lab
  "unary.description": [
    "Một yêu cầu, một phản hồi. Quan sát cách gRPC Client lấy trạng thái hiện tại của robot trong một lần gọi.",
    "One request, one response. Observe how the gRPC Client retrieves the current robot snapshot in a single call.",
  ],
  "unary.diagramCaption": [
    "Sơ đồ minh họa giao tiếp native gRPC giữa hai ứng dụng .NET.",
    "Diagram illustrating native gRPC communication between the two .NET applications.",
  ],
  "unary.getSnapshot": ["Lấy Snapshot", "Get Snapshot"],
  "unary.requesting": ["Đang gửi yêu cầu...", "Requesting..."],
  "unary.status.idle": ["Sẵn sàng", "Ready"],
  "unary.status.pending": ["Đang gọi RPC...", "Requesting..."],
  "unary.status.success": ["Thành công", "Success"],
  "unary.status.error": ["Thất bại", "Failed"],
  "unary.diagram.req": ["RobotRequest × 1", "RobotRequest × 1"],
  "unary.diagram.res": ["RobotState × 1", "RobotState × 1"],
  "unary.diagram.packetOut": ["Yêu cầu R1", "Request R1"],
  "unary.diagram.packetIn": ["Snapshot R1", "Snapshot R1"],
  "unary.errorTitle": ["Yêu cầu thất bại", "Request failed"],
  "unary.errorSummary": [
    "Không thể hoàn tất Unary RPC tới DemoHost/DemoService. Kiểm tra hai dịch vụ .NET đang chạy.",
    "Unable to complete the Unary RPC via DemoHost/DemoService. Verify both .NET services are running.",
  ],
  "unary.successTitle": [
    "Đã nhận snapshot thành công",
    "Snapshot received successfully",
  ],
  "unary.httpStatus": [
    "Mã phản hồi HTTP từ DemoHost: {status}",
    "DemoHost HTTP response: {status}",
  ],
  "unary.howTitle": ["Một cuộc gọi đơn giản", "A single round-trip call"],
  "unary.howBody1": [
    "Client gửi một RobotRequest chứa mã robot. Server xử lý và trả về đúng một RobotState.",
    "The client sends one RobotRequest containing the robot ID. The server processes it and returns a single RobotState.",
  ],
  "unary.howBody2": [
    "Khi cuộc gọi kết thúc, client sẽ không tự động nhận thêm cập nhật mới nếu không gọi lại.",
    "Once the call completes, the client does not receive further updates unless it initiates a new call.",
  ],
  "unary.takeaway": [
    "Unary RPC tuân theo mô hình request-response, phù hợp cho thao tác đọc hoặc cập nhật dữ liệu trong một lượt gọi.",
    "Unary RPC follows a request-response model, ideal for single-shot reads or commands.",
  ],
  "unary.expectedTitle": ["SỐ THÔNG ĐIỆP DỰ KIẾN", "EXPECTED MESSAGES"],
  "unary.expectedNote": [
    "Số thông điệp theo mô hình Unary khi thành công, không phải bộ đếm gói tin mạng thực tế.",
    "Expected message count for a successful Unary call, not a live network packet counter.",
  ],

  // Server Streaming Lab
  "server.description": [
    "Một yêu cầu mở đầu, nhiều phản hồi liên tục trong cùng một cuộc gọi gRPC.",
    "One opening request, continuous response messages streamed over a single gRPC call.",
  ],
  "server.diagramCaption": [
    "Minh họa các thông điệp phản hồi đã được DemoHost đọc từ luồng native gRPC.",
    "Visualizes response messages already read by DemoHost from the native gRPC stream.",
  ],
  "server.watch": ["Theo dõi Telemetry", "Watch Telemetry"],
  "server.stop": ["Ngừng theo dõi", "Stop Watching"],
  "server.phase.idle": ["Sẵn sàng", "Ready"],
  "server.phase.connecting": ["Đang kết nối...", "Connecting..."],
  "server.phase.waiting": [
    "Đang chờ thông điệp đầu tiên...",
    "Waiting for first message...",
  ],
  "server.phase.watching": ["Đang theo dõi", "Watching"],
  "server.phase.stopped": ["Đã dừng theo dõi", "Stopped"],
  "server.phase.completed": ["Luồng đã kết thúc", "Stream completed"],
  "server.phase.error": ["Lỗi luồng", "Failed"],
  "server.diagram.res": [
    "RobotState · đã đọc {count}",
    "RobotState · {count} read",
  ],
  "server.startMission": ["Bắt đầu nhiệm vụ", "Start Mission"],
  "server.resetMission": ["Đặt lại nhiệm vụ", "Reset Mission"],
  "server.missionNote": [
    "Bắt đầu và Đặt lại gọi hai Unary RPC riêng biệt. Bản đồ chỉ cập nhật khi nhận được telemetry từ luồng.",
    "Start and Reset use separate Unary RPCs. The map updates only from incoming telemetry frames.",
  ],
  "server.missionResult": [
    "Lệnh gần nhất: {action}. Trạng thái trả về: {status}.",
    "Last command: {action}. Returned status: {status}.",
  ],
  "server.missionAction.start": ["Bắt đầu nhiệm vụ (StartMission)", "Start Mission"],
  "server.missionAction.reset": ["Đặt lại nhiệm vụ (ResetMission)", "Reset Mission"],
  "server.missionErrorTitle": [
    "Lệnh điều khiển nhiệm vụ thất bại",
    "Mission command failed",
  ],
  "server.streamErrorTitle": [
    "Kết nối luồng telemetry gặp lỗi",
    "Telemetry stream error",
  ],
  "server.recentTitle": ["Phản hồi gRPC gần nhất", "Recent gRPC Responses"],
  "server.recentSubtitle": [
    "Sáu thông điệp gần nhất được chuyển từ DemoHost tới giao diện.",
    "The six most recent messages forwarded from DemoHost to the dashboard.",
  ],
  "server.col.message": ["Thông điệp", "Message"],
  "server.col.sequence": ["Thứ tự", "Sequence"],
  "server.col.position": ["Tọa độ", "Position"],
  "server.col.status": ["Trạng thái", "Status"],
  "server.emptyRecent": [
    "Chưa nhận được thông điệp telemetry nào.",
    "No telemetry received yet.",
  ],
  "server.metricsTitle": ["CHỈ SỐ LUỒNG (STREAM)", "STREAM METRICS"],
  "server.messagesRead": ["Thông điệp gRPC đã đọc", "gRPC messages read"],
  "server.lastReported": [
    "Cập nhật gần nhất bởi DemoHost",
    "Last reported by DemoHost",
  ],
  "server.streamId": ["Mã luồng (Stream ID)", "Stream ID"],
  "server.howBody": [
    "Client mở một cuộc gọi gRPC duy nhất. Server tiếp tục đẩy trạng thái robot qua response stream mà client không cần gọi lại RPC.",
    "The client opens one gRPC call. The server keeps pushing robot state over the response stream without new client requests.",
  ],
  "server.tryStep1": ["Bấm Theo dõi Telemetry.", "Click Watch Telemetry."],
  "server.tryStep2": ["Bấm Bắt đầu nhiệm vụ.", "Click Start Mission."],
  "server.tryStep3": [
    "Bấm Ngừng theo dõi khi robot đang chạy.",
    "Click Stop Watching while the robot is moving.",
  ],
  "server.tryStep4": [
    "Bấm Theo dõi Telemetry lần nữa để đối chiếu.",
    "Click Watch Telemetry again to observe.",
  ],
  "server.tryNote": [
    "Robot Engine trên server vẫn tiếp tục chạy ngay cả khi client ngừng theo dõi luồng.",
    "The server-side Robot Engine keeps running even after the client stops watching the stream.",
  ],

  // Bidirectional Streaming Lab
  "bidi.description": [
    "Gửi lệnh điều khiển và nhận telemetry liên tục đồng thời trên cùng một cuộc gọi gRPC song công.",
    "Send control commands and receive live telemetry concurrently over one duplex gRPC call.",
  ],
  "bidi.diagramCaption": [
    "Các khối phản hồi biểu diễn những sự kiện gRPC gần nhất đã được DemoHost đọc từ phiên hiện tại.",
    "Response tokens represent the latest gRPC events read by DemoHost from the active session.",
  ],
  "bidi.openSession": ["Mở phiên điều khiển", "Open Session"],
  "bidi.endSession": ["Kết thúc phiên", "End Session"],
  "bidi.phase.idle": ["Sẵn sàng", "Ready"],
  "bidi.phase.connecting": ["Đang kết nối...", "Connecting..."],
  "bidi.phase.waiting": [
    "Đang chờ sự kiện đầu tiên...",
    "Waiting for first event...",
  ],
  "bidi.phase.open": ["Phiên đang mở", "Session open"],
  "bidi.phase.closing": ["Đang đóng chiều gửi...", "Completing..."],
  "bidi.phase.completed": ["Hoàn thành", "Completed"],
  "bidi.phase.cancelled": ["Đã hủy phiên", "Cancelled"],
  "bidi.phase.error": ["Lỗi phiên", "Failed"],
  "bidi.diagram.req": [
    "ControlCommand · đã gửi {count}",
    "ControlCommand · {count} written",
  ],
  "bidi.diagram.res": [
    "RobotEvent · đã đọc {count}",
    "RobotEvent · {count} read",
  ],
  "bidi.diagram.cmdPacket": ["Lệnh #{count}", "Cmd #{count}"],
  "bidi.robotControlTitle": ["Điều khiển Robot", "Robot Control"],
  "bidi.liveEvents": ["Sự kiện trực tiếp", "Live events"],
  "bidi.lastState": ["Trạng thái ghi nhận gần nhất", "Last observed state"],
  "bidi.commandsNote": [
    "Mọi lệnh đi qua cùng một request stream đang mở. Không gọi HTTP API Start hay Reset riêng.",
    "Commands flow through the same open request stream—no separate Start or Reset HTTP RPC is called.",
  ],
  "bidi.lastSubmitted": ["Lệnh vừa gửi đi", "Last submitted command"],
  "bidi.serverAck": ["XÁC NHẬN TỪ SERVER (ACK)", "SERVER ACK"],
  "bidi.accepted": ["ĐÃ CHẤP NHẬN", "ACCEPTED"],
  "bidi.rejected": ["BỊ TỪ CHỐI", "REJECTED"],
  "bidi.acceptedShort": ["Chấp nhận", "Accepted"],
  "bidi.rejectedShort": ["Bị từ chối", "Rejected"],
  "bidi.commandId": ["Mã lệnh (Command ID)", "Command ID"],
  "bidi.recentTitle": ["Sự kiện gRPC gần nhất", "Recent gRPC Events"],
  "bidi.col.event": ["Sự kiện", "Event"],
  "bidi.col.kind": ["Loại", "Kind"],
  "bidi.col.detail": ["Chi tiết", "Detail"],
  "bidi.col.state": ["Trạng thái", "State"],
  "bidi.kind.ack": ["ACK", "ACK"],
  "bidi.kind.telemetry": ["Telemetry", "Telemetry"],
  "bidi.emptyRecent": [
    "Chưa nhận được sự kiện nào.",
    "No events received yet.",
  ],
  "bidi.sessionErrorTitle": [
    "Phiên điều khiển gặp lỗi",
    "Control session error",
  ],
  "bidi.metric.commands": ["Lệnh đã gửi", "Commands written"],
  "bidi.metric.events": ["Sự kiện đã đọc", "Events read"],
  "bidi.metric.telemetry": ["Telemetry đã đọc", "Telemetry read"],
  "bidi.metric.acks": ["ACK đã đọc", "ACKs read"],
  "bidi.sessionId": ["Mã phiên (Session ID)", "Session ID"],
  "bidi.howBody": [
    "Client và server có thể gửi thông điệp độc lập theo cả hai chiều trong cùng một cuộc gọi RPC.",
    "Client and server can send messages independently in both directions inside one RPC.",
  ],
  "bidi.tryStep1": ["Bấm Mở phiên điều khiển.", "Click Open Session."],
  "bidi.tryStep2": [
    "Đặt lại robot về trạng thái Sẵn sàng nếu cần.",
    "Reset the robot to Idle if needed.",
  ],
  "bidi.tryStep3": [
    "Bấm Bắt đầu và quan sát robot di chuyển.",
    "Click Start and watch the robot move.",
  ],
  "bidi.tryStep4": ["Bấm Tạm dừng robot.", "Click Pause."],
  "bidi.tryStep5": [
    "Quan sát bộ đếm Telemetry đã đọc vẫn tăng.",
    "Notice Telemetry read keeps incrementing.",
  ],
  "bidi.tryStep6": ["Bấm Tiếp tục để robot chạy tiếp.", "Click Resume."],
  "bidi.tryStep7": ["Bấm Kết thúc phiên.", "Click End Session."],
  "bidi.completionTitle": ["KẾT THÚC LUỒNG", "STREAM COMPLETION"],
  "bidi.completionBody": [
    "Kết thúc phiên đóng chiều gửi (half-close) và chờ server hoàn tất chiều nhận. Hủy sẽ chấm dứt ngay toàn bộ phiên.",
    "End Session completes the request stream (half-close) and waits for the server to finish responding. Cancel aborts the call immediately.",
  ],

  // Data Transfer / Client Streaming Lab
  "transfer.title.client": ["Client Streaming", "Client Streaming"],
  "transfer.title.lab": ["Thí nghiệm truyền dữ liệu", "Data Transfer Lab"],
  "transfer.description": [
    "Cùng một tập dữ liệu nguồn, nhiều chiến lược truyền khác nhau. Khám phá giới hạn kích thước thông điệp gRPC và Client Streaming.",
    "Same source data, different transfer strategies. Explore the gRPC per-message receive limit and Client Streaming.",
  ],
  "transfer.scenario.smallUnary.title": ["A. Unary thông thường", "A. Normal Unary"],
  "transfer.scenario.smallUnary.desc": [
    "Gửi 1 MiB trong một yêu cầu duy nhất.",
    "Send 1 MiB in a single request.",
  ],
  "transfer.scenario.oversizedUnary.title": [
    "B. Unary vượt ngưỡng",
    "B. Oversized Unary",
  ],
  "transfer.scenario.oversizedUnary.desc": [
    "Gửi 8 MiB trong một yêu cầu duy nhất (vượt giới hạn 4 MiB).",
    "Send 8 MiB in a single request (exceeds 4 MiB limit).",
  ],
  "transfer.scenario.chunked.title": [
    "C. Streaming chia nhỏ (Chunked)",
    "C. Chunked Streaming",
  ],
  "transfer.scenario.chunked.desc": [
    "Gửi 8 MiB qua 128 chunk nhỏ kích thước 64 KiB.",
    "Send 8 MiB using 128 smaller 64 KiB chunks.",
  ],
  "transfer.scenario.oversizedStream.title": [
    "D. Streaming vượt ngưỡng",
    "D. Oversized Streaming",
  ],
  "transfer.scenario.oversizedStream.desc": [
    "Gửi 8 MiB trong một chunk duy nhất để kiểm chứng giới hạn theo từng thông điệp.",
    "Send 8 MiB in a single large chunk to verify the per-message limit.",
  ],
  "transfer.plannedCount": ["{count} thông điệp", "{count} message(s)"],
  "transfer.run": ["Chạy thí nghiệm", "Run Experiment"],
  "transfer.phase.idle": ["Sẵn sàng", "Ready"],
  "transfer.phase.connecting": ["Đang kết nối...", "Connecting..."],
  "transfer.phase.running": ["Đang chạy thí nghiệm", "Running experiment"],
  "transfer.phase.finished": ["Đã hoàn tất thí nghiệm", "Experiment finished"],
  "transfer.phase.cancelled": ["Đã hủy", "Cancelled"],
  "transfer.phase.error": [
    "Lỗi kết nối / thực thi",
    "Connection / execution error",
  ],
  "transfer.stageLabel": ["Giai đoạn truyền: {stage}", "Transfer stage: {stage}"],
  "transfer.stageStoppedLabel": [
    "Đã dừng — giai đoạn ghi nhận gần nhất: {stage}",
    "Stopped — last observed stage: {stage}",
  ],
  "transfer.errorTitle": [
    "Lỗi kết nối hoặc thực thi thí nghiệm",
    "Experiment connection or execution error",
  ],
  "transfer.actualStatus": ["TRẠNG THÁI gRPC THỰC TẾ", "ACTUAL gRPC STATUS"],
  "transfer.statusSummary.ok": [
    "Server đã nhận dữ liệu và trả về kết quả tổng hợp UploadResult.",
    "Server received the payload and returned the final UploadResult.",
  ],
  "transfer.statusSummary.resourceExhausted": [
    "Server từ chối thông điệp vì kích thước tuần tự hóa vượt giới hạn nhận 4 MiB cho mỗi thông điệp.",
    "Server rejected the message because its serialized size exceeded the 4 MiB per-message receive limit.",
  ],
  "transfer.prediction": ["So với dự đoán thí nghiệm:", "Experiment prediction:"],
  "transfer.predictionMatched": ["Khớp kỳ vọng", "Matched"],
  "transfer.predictionUnexpected": ["Khác kỳ vọng", "Unexpected result"],
  "transfer.integrityTitle": ["Toàn vẹn dữ liệu", "Data Integrity"],
  "transfer.sourceData": ["DỮ LIỆU NGUỒN", "SOURCE DATA"],
  "transfer.serverResult": ["KẾT QUẢ TỪ SERVER", "SERVER RESULT"],
  "transfer.hashPending": [
    "Mã băm SHA-256 sẽ được tính khi chạy thí nghiệm.",
    "SHA-256 hash will be calculated when running.",
  ],
  "transfer.messagesReceived": ["Số thông điệp đã nhận", "Messages received"],
  "transfer.noResult": ["Chưa có UploadResult cuối cùng.", "No final UploadResult."],
  "transfer.verifiedOk": [
    "ĐÃ XÁC MINH — Số byte, số thông điệp và mã băm SHA-256 khớp hoàn toàn.",
    "VERIFIED — Bytes, message count, and SHA-256 match.",
  ],
  "transfer.verifiedFail": [
    "XÁC MINH THẤT BẠI — Dữ liệu không khớp.",
    "VERIFICATION FAILED — Data mismatch.",
  ],
  "transfer.resultsTitle": ["Bảng kết quả thí nghiệm", "Experiment Results"],
  "transfer.clearResults": ["Xóa lịch sử kết quả", "Clear Results"],
  "transfer.resultsSubtitle": [
    "Kết quả hoàn tất gần nhất cho từng kịch bản A–D.",
    "Latest completed result for each experiment A–D.",
  ],
  "transfer.col.experiment": ["Thí nghiệm", "Experiment"],
  "transfer.col.status": ["Trạng thái gRPC", "gRPC Status"],
  "transfer.col.received": ["Đã nhận", "Received"],
  "transfer.col.verified": ["Xác minh", "Verified"],
  "transfer.compareTitle": [
    "SO SÁNH UNARY VÀ CHUNKED STREAMING",
    "UNARY VS CHUNKED STREAMING",
  ],
  "transfer.compareHash": ["SHA-256 dữ liệu nguồn:", "Source SHA-256:"],
  "transfer.compareSame": ["Giống hệt nhau", "Identical"],
  "transfer.compareDiff": ["Khác nhau", "Different"],
  "transfer.compareConclusion": [
    "Cùng một dữ liệu nguồn, chiến lược truyền khác nhau. Tải lên thành công khi chia thành các thông điệp nhỏ hơn giới hạn.",
    "Same source data, different transfer strategy. Upload succeeded by splitting into smaller messages.",
  ],
  "transfer.metricsTitle": ["THÔNG SỐ TRUYỀN TẢI", "TRANSFER METRICS"],
  "transfer.metric.payload": ["Dung lượng dữ liệu", "Data payload"],
  "transfer.metric.chunk": ["Dung lượng mỗi chunk", "Chunk payload"],
  "transfer.metric.planned": ["Số thông điệp dự kiến", "Planned messages"],
  "transfer.metric.lastSize": [
    "Kích thước thông điệp vừa thử",
    "Last attempted message",
  ],
  "transfer.metric.lastSizeNote": [
    "Là kích thước Protobuf sau tuần tự hóa, không phải tổng lưu lượng mạng.",
    "Serialized Protobuf size only, not total network traffic.",
  ],
  "transfer.transferId": ["Mã truyền (Transfer ID)", "Transfer ID"],
  "transfer.limitTitle": ["GIỚI HẠN KÍCH THƯỚC THÔNG ĐIỆP", "MESSAGE SIZE LIMIT"],
  "transfer.limitBody": [
    "Giới hạn nhận 4 MiB được áp dụng cho từng thông điệp gRPC riêng lẻ, không phải tổng dung lượng của cả luồng.",
    "The 4 MiB receive limit applies to each individual gRPC message, not the total stream size.",
  ],
  "transfer.thinkTitle": ["SUY NGHĨ TRƯỚC KHI CHẠY", "THINK BEFORE YOU RUN"],
  "transfer.thinkBody": [
    "Nếu một chunk duy nhất vẫn chứa đủ 8 MiB dữ liệu, liệu chuyển sang Streaming có giúp tránh lỗi ResourceExhausted không?",
    "If a single chunk still carries 8 MiB of data, does switching to Streaming avoid ResourceExhausted?",
  ],
  "transfer.clientStreamTitle": ["CLIENT STREAMING", "CLIENT STREAMING"],
  "transfer.clientStreamBody1": [
    "Client ghi nhiều thông điệp yêu cầu liên tiếp. Sau lời gọi CompleteAsync(), server trả về đúng một kết quả tổng hợp.",
    "The client writes multiple request messages. After CompleteAsync(), the server returns a single aggregated result.",
  ],
  "transfer.clientStreamBody2": [
    "Tiến trình là số lượt ghi quan sát tại phía client, không phải ACK riêng lẻ từ server cho từng chunk.",
    "Progress reflects client-side writes only, not per-chunk ACKs from the server.",
  ],
  "transfer.diagram.serverLimit": [
    "Giới hạn nhận phía server: {limit} · Trên mỗi thông điệp",
    "Server receive limit: {limit} · Per message",
  ],
  "transfer.diagram.reqTitle": ["Các thông điệp yêu cầu", "Request messages"],
  "transfer.diagram.planned": ["{count} dự kiến", "{count} planned"],
  "transfer.diagram.oneMessage": ["Một thông điệp yêu cầu duy nhất", "One request message"],
  "transfer.diagram.verifiedByResult": [
    "Đã xác minh qua kết quả cuối cùng",
    "Verified by final result",
  ],
  "transfer.diagram.chunkTooltip": ["Chunk {index}: {state}", "Chunk {index}: {state}"],
  "transfer.diagram.chunkState.verified": [
    "Đã xác minh ở kết quả cuối",
    "Final result verified",
  ],
  "transfer.diagram.chunkState.written": [
    "Client đã ghi xong",
    "Client write completed",
  ],
  "transfer.diagram.chunkState.planned": ["Dự kiến", "Planned"],
  "transfer.diagram.legendPlanned": ["Dự kiến", "Planned"],
  "transfer.diagram.legendWritten": ["Đã ghi từ client", "Outgoing / written"],
  "transfer.diagram.legendVerified": [
    "Đã xác minh kết quả cuối",
    "Final result verified",
  ],
  "transfer.diagram.progressLabel": [
    "Số lượt ghi đã hoàn tất tại client",
    "Client writes completed",
  ],
  "transfer.diagram.progressLastObserved": [
    "Tiến trình ghi nhận gần nhất (đã dừng)",
    "Last observed client writes (stopped)",
  ],
  "transfer.diagram.progressAria": [
    "Tiến trình ghi dữ liệu phía client",
    "Client-side write progress",
  ],
  "transfer.diagram.serverResponse": ["PHẢN HỒI TỪ SERVER", "SERVER RESPONSE"],
  "transfer.diagram.waitingResult": [
    "Đang chờ kết quả cuối cùng",
    "Waiting for final result",
  ],
  "transfer.diagram.cancelledNoResult": [
    "Đã hủy — chưa có UploadResult cuối cùng",
    "Cancelled — no final UploadResult",
  ],
  "transfer.diagram.errorNoResult": [
    "Lỗi kết nối — chưa có UploadResult cuối cùng",
    "Connection error — no final UploadResult",
  ],
  "transfer.diagram.statusPrefix": ["Trạng thái gRPC: {status}", "gRPC status: {status}"],
  "transfer.diagram.chunkPacket": ["Chunk #{count}", "Chunk #{count}"],
  "transfer.diagram.resultPacket": ["UploadResult", "UploadResult"],

  // Performance Lab & Charts
  "perf.title": ["Thí nghiệm hiệu năng", "Performance Lab"],
  "perf.description": [
    "So sánh REST/JSON và gRPC/Protobuf trên cùng tập dữ liệu, cùng server và điều kiện truyền tải HTTP/2 + TLS.",
    "Compare REST/JSON and gRPC/Protobuf using the exact same dataset, server, and HTTP/2 + TLS transport conditions.",
  ],
  "perf.datasetSize": ["KÍCH THƯỚC TẬP DỮ LIỆU", "DATASET SIZE"],
  "perf.records": ["bản ghi", "records"],
  "perf.config.transport": ["Truyền tải", "Transport"],
  "perf.config.security": ["Bảo mật", "Security"],
  "perf.config.concurrency": ["Đồng thời", "Concurrency"],
  "perf.config.rounds": ["Số vòng (Rounds)", "Rounds"],
  "perf.config.samples": ["Mẫu / giao thức", "Samples / protocol"],
  "perf.config.compression": ["Nén payload", "Payload compression"],
  "perf.config.off": ["Tắt", "Off"],
  "perf.run": ["Chạy benchmark", "Run Benchmark"],
  "perf.status.running": [
    "Đang thực thi các lượt warm-up và đo chính thức trong .NET...",
    "Executing warm-up and measured rounds in .NET...",
  ],
  "perf.status.cancelled": ["Đã hủy benchmark.", "Benchmark cancelled."],
  "perf.status.completed": ["Đã hoàn tất benchmark.", "Benchmark finished."],
  "perf.status.idle": ["Sẵn sàng chạy đo đạc.", "Ready to benchmark."],
  "perf.errorTitle": ["Benchmark thất bại", "Benchmark failed"],
  "perf.resultsTitle": ["Kết quả Benchmark", "Benchmark Results"],
  "perf.awaiting": [
    "Chưa có số liệu đo đạc thật. Chọn kích thước tập dữ liệu và bấm Chạy benchmark.",
    "Awaiting actual benchmark measurements. Choose a dataset size and click Run Benchmark.",
  ],
  "perf.datasetSummary": [
    "Tập dữ liệu: {count} bản ghi",
    "Dataset: {count} records",
  ],
  "perf.successfulRequests": ["Yêu cầu thành công", "Successful requests"],
  "perf.errorsLabel": ["Lỗi: {count}", "Errors: {count}"],
  "perf.meanLabel": ["Trung bình (Mean): {value}", "Mean: {value}"],
  "perf.validBanner": [
    "HỢP LỆ — Tất cả phản hồi đo đạc đều vượt qua bước xác thực tập dữ liệu.",
    "VALID — All measured responses passed dataset validation.",
  ],
  "perf.invalidBanner": [
    "KHÔNG HỢP LỆ — Không sử dụng lượt chạy này để rút ra kết luận hiệu năng.",
    "INVALID — Do not use this run to draw performance conclusions.",
  ],
  "perf.debugWarning": [
    "Runner đang được biên dịch ở chế độ Debug. Hãy dùng cấu hình Release cho các phép đo chính thức.",
    "Runner was built in Debug mode. Use Release mode for final measurements.",
  ],
  "perf.exportJson": ["Xuất JSON", "Export JSON"],
  "perf.exportCsv": ["Xuất CSV", "Export CSV"],
  "perf.measuredComparison": ["So sánh số liệu đo đạc", "Measured Comparison"],
  "perf.metric.sizeTitle": [
    "Kích thước phản hồi tuần tự hóa",
    "Serialized response size",
  ],
  "perf.metric.sizeDesc": ["Nhỏ hơn là gọn hơn.", "Lower is smaller."],
  "perf.metric.p50Title": ["Độ trễ trung vị (p50)", "Median latency (p50)"],
  "perf.metric.p95Title": ["Độ trễ đuôi (p95)", "Tail latency (p95)"],
  "perf.metric.lowerBetter": ["Thấp hơn là tốt hơn.", "Lower is better."],
  "perf.metric.rateTitle": [
    "Tốc độ xử lý hiệu dụng",
    "Effective request rate",
  ],
  "perf.metric.rateDesc": [
    "Cao hơn là tốt hơn; concurrency = 1.",
    "Higher is better; concurrency = 1.",
  ],
  "perf.sizeDiffTitle": [
    "CHÊNH LỆCH KÍCH THƯỚC PHẢN HỒI",
    "RESPONSE SIZE DIFFERENCE",
  ],
  "perf.sizeDiffSmaller": [
    "Phản hồi Protobuf nhỏ hơn JSON {percent}% trong lượt đo này.",
    "Protobuf response is {percent}% smaller than JSON in this run.",
  ],
  "perf.sizeDiffLarger": [
    "Phản hồi Protobuf lớn hơn JSON {percent}% trong lượt đo này.",
    "Protobuf response is {percent}% larger than JSON in this run.",
  ],
  "perf.sizeDiffNote": [
    "Chỉ tính payload đã tuần tự hóa, không phải toàn bộ lưu lượng mạng.",
    "Serialized payload only. Not total network traffic.",
  ],
  "perf.failedSamplesTitle": [
    "Mẫu bị lỗi ({count})",
    "Failed Samples ({count})",
  ],
  "perf.failedSampleRow": [
    "{protocol} · Vòng {round} · Lần {iteration}: {error}",
    "{protocol} · Round {round} · Request {iteration}: {error}",
  ],
  "perf.exportInspectHint": [
    "Xuất báo cáo đầy đủ (JSON/CSV) để kiểm tra toàn bộ từng mẫu đo.",
    "Export the full report (JSON/CSV) to inspect every recorded sample.",
  ],
  "perf.runInfoTitle": ["Thông tin tái lập lượt đo", "Run Information"],
  "perf.info.runId": ["Mã lượt đo (Run ID)", "Run ID"],
  "perf.info.runtime": ["Môi trường Runtime", "Runtime"],
  "perf.info.os": ["Hệ điều hành", "Operating system"],
  "perf.info.cpu": ["Số luồng CPU logic", "Logical processors"],
  "perf.info.build": ["Cấu hình Build", "Build"],
  "perf.info.endpoint": ["Endpoint", "Endpoint"],
  "perf.info.startedAt": ["Bắt đầu lúc (UTC)", "Started at (UTC)"],
  "perf.info.datasetVersion": ["Phiên bản tập dữ liệu", "Dataset version"],
  "perf.info.transport": ["Giao thức truyền tải", "Transport"],
  "perf.info.compression": ["Nén dữ liệu", "Compression"],
  "perf.info.warmups": ["Warm-up / block", "Warm-ups / block"],
  "perf.info.timeout": ["Timeout / lời gọi", "Timeout / call"],
  "perf.info.sha256": ["Mã băm SHA-256 tập dữ liệu", "Dataset SHA-256"],
  "perf.sidebar.sameDataset": ["CÙNG TẬP DỮ LIỆU", "SAME DATASET"],
  "perf.sidebar.recordsCount": [
    "{count} bản ghi robot",
    "{count} robot records",
  ],
  "perf.sidebar.sameDatasetNote": [
    "Hai endpoint trả cùng một dữ liệu logic trên cùng ASP.NET Core server.",
    "Both endpoints serve the exact same logical data from the same ASP.NET Core server.",
  ],
  "perf.sidebar.execOrder": ["THỨ TỰ THỰC THI", "EXECUTION ORDER"],
  "perf.sidebar.execOrderNote": [
    "5 lượt warm-up trước mỗi block. Hai giao thức chạy tuần tự xen kẽ, không chạy đồng thời.",
    "5 warm-up requests before each block. Protocols alternate sequentially and never run concurrently.",
  ],
  "perf.sidebar.whatWeMeasure": ["PHẠM VI ĐO LƯỜNG", "WHAT WE MEASURE"],
  "perf.sidebar.measureBody1": [
    "Độ trễ được đo từ ngay trước khi gọi API đến sau khi nhận và giải tuần tự hóa xong phản hồi.",
    "Latency is measured from just before the API call until the response is received and deserialized.",
  ],
  "perf.sidebar.measureBody2": [
    "Không tính thời gian vẽ biểu đồ, cập nhật giao diện hay xuất tệp báo cáo.",
    "Excludes chart rendering, UI updates, and report export overhead.",
  ],
  "perf.sidebar.remember": ["LƯU Ý KHÁCH QUAN", "REMEMBER"],
  "perf.sidebar.rememberBody": [
    "Kết quả phụ thuộc tập dữ liệu, phần cứng, runtime, tải công việc và cách triển khai. Nên đóng các stream live khi chạy đo đạc. Không có giao thức nào luôn nhanh hơn trong mọi tình huống.",
    "Results depend on dataset, hardware, runtime, workload, and implementation. Close live streams before benchmarking. No single protocol wins in every scenario.",
  ],

  // Performance Lab — Recorded Fallback Mode (P7.2)
  "perf.mode.label": ["NGUỒN DỮ LIỆU BENCHMARK", "BENCHMARK DATA SOURCE"],
  "perf.mode.live": ["Đo trực tiếp", "Live benchmark"],
  "perf.mode.recorded": ["Kết quả đã ghi", "Recorded results"],
  "perf.mode.disabledHint": [
    "Đang chạy đo trực tiếp — hãy chờ hoàn tất hoặc bấm Hủy trước khi chuyển chế độ.",
    "A live benchmark is running — wait for completion or cancel before switching modes.",
  ],
  "perf.recorded.bannerTitle": [
    "ĐÃ GHI — Không phải phép đo hiện tại",
    "RECORDED — Not a live measurement",
  ],
  "perf.recorded.bannerBodyBundled": [
    "Báo cáo được thu từ chiến dịch Release chính thức ({campaignId}) và đóng gói sẵn trong ứng dụng để dự phòng khi demo gặp sự cố mạng hoặc tải nền.",
    "Loaded from an official bundled Release campaign artifact ({campaignId}) as a transparent fallback when live benchmarking is unavailable.",
  ],
  "perf.recorded.bannerBodyImported": [
    "Tệp JSON do người dùng nhập trực tiếp từ máy ({fileName}). Cấu trúc và sự khớp giữa mẫu thô với chỉ số tổng hợp đã được kiểm tra cục bộ; nguồn gốc phần cứng/môi trường không thể xác thực mật mã chỉ từ tệp JSON.",
    "Loaded from a user-imported local JSON file ({fileName}). Structure and sample-to-aggregate integrity were verified locally; hardware/origin provenance is not cryptographically verified from JSON alone.",
  ],
  "perf.recorded.bundledTitle": [
    "BÁO CÁO ĐÃ GHI SẴN (CAMPAIGN RELEASE)",
    "BUNDLED RECORDED REPORTS (RELEASE CAMPAIGN)",
  ],
  "perf.recorded.bundledHint": [
    "Chọn một báo cáo đã thu trước (100 / 1.000 / 10.000 bản ghi) mà không cần kết nối backend.",
    "Select a pre-recorded Release campaign report (100 / 1,000 / 10,000 records) without needing the backend.",
  ],
  "perf.recorded.importButton": [
    "Nhập tệp JSON cục bộ",
    "Import local JSON",
  ],
  "perf.recorded.clearRecorded": [
    "Xóa báo cáo đang xem",
    "Clear recorded view",
  ],
  "perf.recorded.loading": [
    "Đang tải và xác thực báo cáo đã ghi...",
    "Loading and validating recorded report...",
  ],
  "perf.recorded.awaiting": [
    "Chọn một báo cáo đã ghi ở trên hoặc nhập tệp JSON benchmark cục bộ để xem lại số liệu mà không chạy đo trực tiếp.",
    "Select a bundled recorded report above or import a local benchmark JSON file to inspect results without running a live benchmark.",
  ],
  "perf.recorded.sourceLabel": ["Nguồn dữ liệu", "Source"],
  "perf.recorded.sourceBundled": [
    "Chiến dịch Release đã đóng gói ({campaignId})",
    "Bundled Release campaign ({campaignId})",
  ],
  "perf.recorded.sourceImported": [
    "Tệp JSON nhập cục bộ ({fileName}) — chưa xác thực xuất xứ mật mã",
    "User-imported JSON ({fileName}) — origin not cryptographically verified",
  ],
  "perf.recorded.environmentLabel": ["Môi trường ghi nhận", "Recorded environment"],
  "perf.recorded.selectionRuleLabel": ["Quy tắc chọn mẫu", "Selection rule"],
  "perf.recorded.validationErrorTitle": [
    "Tệp báo cáo đã ghi không hợp lệ và đã bị từ chối",
    "Recorded report failed validation and was rejected",
  ],
  "perf.recorded.err.file_too_large": [
    "Tệp vượt quá giới hạn kích thước an toàn (5 MiB) trước khi phân tích JSON.",
    "File exceeds the 5 MiB safety limit before JSON parsing.",
  ],
  "perf.recorded.err.invalid_json": [
    "Nội dung không phải JSON hợp lệ.",
    "File content is not valid JSON.",
  ],
  "perf.recorded.err.invalid_root": [
    "JSON gốc không phải đối tượng báo cáo benchmark.",
    "Root JSON value is not a benchmark report object.",
  ],
  "perf.recorded.err.invalid_metadata": [
    "Thiếu trường siêu dữ liệu bắt buộc hoặc sai kiểu dữ liệu (runId, timestamp, SHA-256, cấu hình).",
    "Missing required metadata fields or invalid types (runId, timestamp, SHA-256, configuration).",
  ],
  "perf.recorded.err.unsupported_record_count": [
    "Số lượng bản ghi không thuộc tập hợp được hỗ trợ (100, 1.000 hoặc 10.000).",
    "Record count is not one of the supported datasets (100, 1,000, or 10,000).",
  ],
  "perf.recorded.err.invalid_samples": [
    "Danh sách mẫu đo thô không khớp số vòng × số lần đo hoặc thiếu giao thức REST/gRPC.",
    "Raw samples list does not match rounds × requestsPerRound or lacks REST/gRPC parity.",
  ],
  "perf.recorded.err.duplicate_sample": [
    "Phát hiện khóa mẫu bị trùng lặp (protocol, round, iteration).",
    "Duplicate sample key detected (protocol, round, iteration).",
  ],
  "perf.recorded.err.sample_inconsistency": [
    "Mẫu đo có mâu thuẫn giữa trạng thái success, lỗi, latency hoặc responseBytes.",
    "A sample has inconsistent success, error, latencyMs, or responseBytes fields.",
  ],
  "perf.recorded.err.metrics_mismatch": [
    "Chỉ số tổng hợp (mean/p50/p95/rate/bytes) không khớp khi tính lại từ các mẫu đo thô.",
    "Summary metrics (mean/p50/p95/rate/bytes) do not match recomputation from raw samples.",
  ],
  "perf.recorded.err.forged_valid_flag": [
    "Cờ valid trong báo cáo mâu thuẫn với kết quả kiểm chứng mẫu đo thô.",
    "Report valid flag contradicts raw sample verification.",
  ],
  "perf.recorded.manifestUnavailable": [
    "Không thể tải danh mục báo cáo đóng gói sẵn; bạn vẫn có thể nhập tệp JSON cục bộ.",
    "Bundled recorded report manifest could not be loaded; you can still import a local JSON file.",
  ],

  // Latency Explorer (ECDF)
  "ecdf.title": ["Phân phối độ trễ (ECDF)", "Latency distribution (ECDF)"],
  "ecdf.subtitle": [
    "Tỷ lệ yêu cầu thành công hoàn tất trong từng ngưỡng độ trễ.",
    "Fraction of successful requests completing within each latency threshold.",
  ],
  "ecdf.aria": [
    "Biểu đồ phân phối độ trễ thực nghiệm ECDF giữa REST và gRPC",
    "Empirical cumulative latency distribution (ECDF) for REST and gRPC",
  ],
  "ecdf.xAxis": ["Độ trễ (ms)", "Latency (ms)"],
  "ecdf.legendRest": ["REST · {count} mẫu", "REST · {count} samples"],
  "ecdf.legendGrpc": ["gRPC · {count} mẫu", "gRPC · {count} samples"],
  "ecdf.roundTableTitle": [
    "So sánh chi tiết theo từng vòng",
    "Round-by-round comparison",
  ],
  "ecdf.col.round": ["Vòng", "Round"],
  "ecdf.footnote": [
    "Tính trực tiếp từ các mẫu thành công đã ghi nhận. Trục hoành bao phủ giá trị độ trễ lớn nhất quan sát được.",
    "Calculated directly from recorded successful samples. The horizontal axis spans the maximum observed latency.",
  ],
} as const satisfies Record<string, LocalizedText>;

export type TranslationKey = keyof typeof messages;
