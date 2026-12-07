import 'dart:async';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'package:video_player/video_player.dart';
import '../core/app_state.dart';
import '../core/localization.dart';
import '../core/theme.dart';
import '../widgets.dart';
import 'call_screen.dart';

class MessagesScreen extends StatefulWidget {
  const MessagesScreen({super.key});

  @override
  State<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends State<MessagesScreen>
    with WidgetsBindingObserver {
  List<dynamic> threads = [];
  bool busy = true;
  bool _loading = false;
  Timer? _threadRefresh;
  String? error;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    load();
    _threadRefresh = Timer.periodic(const Duration(seconds: 10), (_) {
      load(silent: true);
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) load(silent: true);
  }

  Future<void> load({bool silent = false}) async {
    if (_loading) return;
    _loading = true;
    if (!silent && mounted) {
      setState(() {
        busy = true;
        error = null;
      });
    }
    try {
      final state = context.read<AppState>();
      final List<dynamic> result = state.demoMode
          ? [
              {
                'id': 'thread-1',
                'case': {'title': 'Orphan support request'},
                'participants': [
                  {'id': 'demo-helper-1', 'name': 'Sarah Johnson'},
                  {'id': 'demo-user', 'name': 'Helpi Demo User'}
                ],
                'lastMessage':
                    'I would like to offer KES 5,000. Let’s connect.',
              },
              {
                'id': 'thread-2',
                'case': {'title': 'War survivor support request'},
                'participants': [
                  {'id': 'demo-helper-2', 'name': 'James Otieno'},
                  {'id': 'demo-user', 'name': 'Helpi Demo User'}
                ],
                'lastMessage': 'Thank you for reaching out.',
              },
            ]
          : await state.api.threads();
      if (mounted) setState(() => threads = result);
    } catch (e) {
      if (mounted && (!silent || threads.isEmpty)) {
        setState(() => error = e.toString().replaceFirst('Exception: ', ''));
      }
    } finally {
      _loading = false;
      if (mounted && busy) setState(() => busy = false);
    }
  }

  @override
  void dispose() {
    _threadRefresh?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  Widget build(BuildContext c) {
    final appState = context.watch<AppState>();
    final l = AppLocalizations(appState.locale);
    final currentUserId = appState.user?['id']?.toString();
    return Scaffold(
      appBar: AppBar(title: Text(l.get('messages'))),
      body: RefreshIndicator(
        onRefresh: load,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 900),
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(16, 18, 16, 32),
              children: [
                Container(
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                        colors: [orange, orangeDark],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight),
                    borderRadius: BorderRadius.circular(22),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.forum_outlined,
                          color: Colors.white, size: 26),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(l.get('talk_request'),
                                style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 18,
                                    fontWeight: FontWeight.w900)),
                            const SizedBox(height: 5),
                            Text(l.get('chat_hint'),
                                style: const TextStyle(
                                    color: Colors.white70, height: 1.35)),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 22),
                Text(l.get('your_conversations'),
                    style: const TextStyle(
                        fontSize: 21, fontWeight: FontWeight.w900)),
                const SizedBox(height: 10),
                if (busy)
                  const Padding(
                    padding: EdgeInsets.all(30),
                    child:
                        Center(child: CircularProgressIndicator(color: orange)),
                  )
                else if (error != null)
                  HelpiErrorState(message: error!, onRetry: load)
                else if (threads.isEmpty)
                  HelpiEmptyState(
                    icon: Icons.chat_bubble_outline,
                    title: l.get('no_conversations'),
                    message: l.get('conversations_empty_hint'),
                  )
                else
                  ...threads.map((thread) {
                    final threadCase = thread['case'];
                    final title = threadCase is Map
                        ? (threadCase['title']?.toString() ?? 'Support request')
                        : 'Helpi Support';
                    final participants = thread['participants'];
                    final peerName = _peerName(participants, currentUserId);
                    final latest = thread['lastMessage'] ??
                        _lastMessage(thread['messages']);
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Card(
                        clipBehavior: Clip.antiAlias,
                        child: InkWell(
                          onTap: () async {
                            await Navigator.push(
                              c,
                              MaterialPageRoute(
                                builder: (_) => ThreadScreen(
                                  id: thread['id'].toString(),
                                  title: title,
                                  peerName: peerName,
                                ),
                              ),
                            );
                            if (mounted) await load();
                          },
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Row(children: [
                              CircleAvatar(
                                radius: 25,
                                backgroundColor: orange.withValues(alpha: .12),
                                foregroundColor: orange,
                                child: Text(_initials(peerName),
                                    style: const TextStyle(
                                        fontWeight: FontWeight.w900)),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(peerName,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w900,
                                            fontSize: 16)),
                                    const SizedBox(height: 3),
                                    Text(title,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                            color: navy,
                                            fontWeight: FontWeight.w700,
                                            fontSize: 13)),
                                    const SizedBox(height: 5),
                                    Text(
                                      latest?.toString() ??
                                          'Open your conversation',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                          color: Colors.black54, fontSize: 13),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 6),
                              const Icon(Icons.chevron_right,
                                  color: Colors.black45),
                            ]),
                          ),
                        ),
                      ),
                    );
                  }),
              ],
            ),
          ),
        ),
      ),
    );
  }

  String _peerName(dynamic participants, String? currentUserId) {
    if (participants is List) {
      for (final participant in participants) {
        if (participant is Map &&
            participant['id']?.toString() != currentUserId &&
            participant['name'] != null) {
          return participant['name'].toString();
        }
      }
    }
    return 'Helpi member';
  }

  String? _lastMessage(dynamic value) {
    if (value is List && value.isNotEmpty && value.first is Map) {
      final body = value.first['body']?.toString() ?? '';
      if (body.isNotEmpty) return body;
      final mime = value.first['attachmentMimeType']?.toString() ?? '';
      if (mime.startsWith('image/')) return '🖼️ Image';
      if (mime.startsWith('video/')) return '🎥 Video';
      return value.first['attachmentName']?.toString();
    }
    return null;
  }

  String _initials(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    return parts.length > 1
        ? '${parts.first[0]}${parts.last[0]}'.toUpperCase()
        : (name.isNotEmpty ? name[0].toUpperCase() : 'H');
  }
}

class ThreadScreen extends StatefulWidget {
  final String id;
  final String title;
  final String peerName;
  final String? initialMessage;

  const ThreadScreen({
    super.key,
    required this.id,
    required this.title,
    required this.peerName,
    this.initialMessage,
  });

  @override
  State<ThreadScreen> createState() => _ThreadScreenState();
}

class _ThreadScreenState extends State<ThreadScreen> {
  final List<dynamic> messages = [];
  final body = TextEditingController();
  final scroll = ScrollController();
  bool busy = true;
  bool sending = false;
  String? error;
  Timer? _messageRefresh;
  io.Socket? _realtime;

  @override
  void initState() {
    super.initState();
    load();
    WidgetsBinding.instance.addPostFrameCallback((_) => _connectRealtime());
    _messageRefresh = Timer.periodic(const Duration(seconds: 5), (_) {
      if (!mounted || busy || sending || context.read<AppState>().demoMode) {
        return;
      }
      load(silent: true);
    });
  }

  void _connectRealtime() {
    if (!mounted) return;
    final state = context.read<AppState>();
    final token = state.api.token;
    if (state.demoMode || token == null || token.isEmpty) return;
    final origin = state.api.base.replaceFirst(RegExp(r'/api/?$'), '');
    final socket = io.io('$origin/realtime', <String, dynamic>{
      'transports': ['websocket'],
      'auth': {'token': token},
      'autoConnect': true
    });
    _realtime = socket;
    socket
        .onConnect((_) => socket.emit('thread:join', {'threadId': widget.id}));
    socket.on('message:new', _receiveRealtimeMessage);
    socket.on('call:incoming', (event) {
      if (!mounted ||
          event is! Map ||
          event['threadId']?.toString() != widget.id) {
        return;
      }
      _incomingCall(event['type']?.toString() == 'video');
    });
  }

  void _receiveRealtimeMessage(dynamic value) {
    if (!mounted || value is! Map) return;
    final message = Map<String, dynamic>.from(value);
    final id = message['id']?.toString();
    if (id == null || messages.any((known) => known['id']?.toString() == id)) {
      return;
    }
    setState(() {
      messages.add(message);
      error = null;
    });
    _scrollToLatest();
  }

  Future<void> _incomingCall(bool video) async {
    if (!mounted) return;
    final accept = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
              icon: Icon(video ? Icons.videocam : Icons.call, color: orange),
              title: Text('${video ? 'Video' : 'Audio'} call'),
              content: Text('${widget.peerName} is calling.'),
              actions: [
                TextButton(
                    onPressed: () => Navigator.pop(ctx, false),
                    child: const Text('Decline')),
                FilledButton(
                    onPressed: () => Navigator.pop(ctx, true),
                    child: const Text('Answer'))
              ],
            ));
    if (!mounted) return;
    if (accept == true) {
      await _openCall(video: video, initiator: false);
    } else {
      _realtime?.emit('call:reject', {'threadId': widget.id});
    }
  }

  Future<void> _openCall({required bool video, required bool initiator}) async {
    final state = context.read<AppState>();
    final token = state.api.token;
    if (token == null || token.isEmpty) return;
    await Navigator.push(
        context,
        MaterialPageRoute(
            builder: (_) => CallScreen(
                  threadId: widget.id,
                  peerName: widget.peerName,
                  apiBase: state.api.base,
                  token: token,
                  video: video,
                  initiator: initiator,
                )));
  }

  Future<void> _startCall({required bool video}) async {
    if (context.read<AppState>().demoMode) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Calls are available when connected to Helpi.')));
      return;
    }
    await _openCall(video: video, initiator: true);
  }

  Future<void> _chooseAttachment() async {
    final isVideo = await showModalBottomSheet<bool>(
        context: context,
        builder: (ctx) => SafeArea(
                child: Wrap(children: [
              ListTile(
                  leading: const Icon(Icons.image_outlined),
                  title: const Text('Choose an image'),
                  onTap: () => Navigator.pop(ctx, false)),
              ListTile(
                  leading: const Icon(Icons.video_library_outlined),
                  title: const Text('Choose a video'),
                  onTap: () => Navigator.pop(ctx, true)),
            ])));
    if (isVideo == null || !mounted) return;
    final picker = ImagePicker();
    final file = isVideo
        ? await picker.pickVideo(
            source: ImageSource.gallery,
            maxDuration: const Duration(minutes: 3))
        : await picker.pickImage(
            source: ImageSource.gallery, imageQuality: 88, maxWidth: 2400);
    if (file != null && mounted) await _uploadAttachment(file);
  }

  Future<void> _uploadAttachment(XFile file) async {
    final state = context.read<AppState>();
    if (state.demoMode) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Media sharing needs a connected account.')));
      return;
    }
    final bytes = await file.readAsBytes();
    final lower = file.name.toLowerCase();
    final mime = file.mimeType ??
        (lower.endsWith('.png')
            ? 'image/png'
            : lower.endsWith('.webp')
                ? 'image/webp'
                : lower.endsWith('.mp4')
                    ? 'video/mp4'
                    : lower.endsWith('.mov')
                        ? 'video/quicktime'
                        : lower.endsWith('.webm')
                            ? 'video/webm'
                            : 'image/jpeg');
    setState(() => sending = true);
    try {
      final upload =
          await state.api.chatUploadUrl(widget.id, mime, bytes.length);
      final uploadHeaders = upload['uploadHeaders'] is Map
          ? Map<String, String>.from((upload['uploadHeaders'] as Map)
              .map((k, v) => MapEntry(k.toString(), v.toString())))
          : {'Content-Type': mime};
      final response = await http
          .put(Uri.parse(upload['uploadUrl'].toString()),
              headers: uploadHeaders, body: bytes)
          .timeout(const Duration(minutes: 2));
      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw Exception('Media upload failed. Please try again.');
      }
      final sent = await state.api.sendChatAttachment(widget.id,
          key: upload['key'].toString(),
          name: file.name,
          mimeType: mime,
          caption: body.text);
      if (!mounted) return;
      setState(() {
        messages.add(sent);
        body.clear();
        error = null;
      });
      _scrollToLatest();
    } catch (e) {
      if (mounted) {
        setState(() => error = e.toString().replaceFirst('Exception: ', ''));
      }
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  Future<void> load({bool silent = false}) async {
    if (!silent) {
      setState(() {
        busy = true;
        error = null;
      });
    }
    try {
      final state = context.read<AppState>();
      final List<dynamic> result = state.demoMode
          ? _demoMessages()
          : await state.api.threadMessages(widget.id);
      if (state.demoMode && widget.initialMessage != null) {
        result.add({
          'senderId': state.user?['id'] ?? 'demo-user',
          'senderName': 'You',
          'body': widget.initialMessage,
        });
      }
      if (mounted) {
        var receivedNewMessage = false;
        setState(() {
          final knownIds = messages
              .map((message) => message['id']?.toString())
              .whereType<String>()
              .toSet();
          for (final message in result) {
            final id = message['id']?.toString();
            if (id == null || knownIds.add(id)) {
              messages.add(message);
              receivedNewMessage = true;
            }
          }
          if (error != null) error = null;
        });
        if (receivedNewMessage) _scrollToLatest();
      }
    } catch (e) {
      if (mounted) {
        setState(() => error = e.toString().replaceFirst('Exception: ', ''));
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  List<Map<String, dynamic>> _demoMessages() => [
        {
          'senderId': 'demo-helper',
          'senderName': widget.peerName,
          'body': 'Hello, I would like to connect and offer support.',
        },
        {
          'senderId': 'demo-user',
          'senderName': 'You',
          'body': 'Thank you for reaching out. I appreciate your support.',
        },
      ];

  Future<void> send() async {
    final message = body.text.trim();
    if (message.isEmpty || sending) return;
    final state = context.read<AppState>();
    if (state.demoMode) {
      setState(() {
        messages.add({
          'senderId': state.user?['id'] ?? 'demo-user',
          'senderName': 'You',
          'body': message,
        });
        body.clear();
      });
      _scrollToLatest();
      return;
    }

    setState(() {
      sending = true;
      error = null;
    });
    try {
      final sent = await state.api.sendMessage(widget.id, message);
      if (mounted) {
        setState(() {
          messages.add(sent);
          body.clear();
        });
        _scrollToLatest();
      }
    } catch (e) {
      if (mounted) {
        setState(() => error = e.toString().replaceFirst('Exception: ', ''));
      }
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  void _scrollToLatest() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (scroll.hasClients) {
        scroll.animateTo(
          scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  void dispose() {
    _messageRefresh?.cancel();
    _realtime?.disconnect();
    _realtime?.dispose();
    body.dispose();
    scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext c) {
    final appState = context.watch<AppState>();
    final l = AppLocalizations(appState.locale);
    final userId = appState.user?['id']?.toString();
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(widget.peerName,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style:
                  const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
          Text(widget.title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11, color: Colors.white70)),
        ]),
        actions: [
          IconButton(
            tooltip: l.get('voice_call'),
            icon: const Icon(Icons.phone_outlined),
            onPressed: () => _startCall(video: false),
          ),
          IconButton(
            tooltip: l.get('video_call'),
            icon: const Icon(Icons.videocam_outlined),
            onPressed: () => _startCall(video: true),
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: Column(children: [
          Expanded(
            child: busy
                ? const Center(child: CircularProgressIndicator(color: orange))
                : error != null && messages.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(20),
                          child:
                              HelpiErrorState(message: error!, onRetry: load),
                        ),
                      )
                    : messages.isEmpty
                        ? Center(
                            child: Padding(
                              padding: const EdgeInsets.all(24),
                              child: Text(
                                l.get('say_hello'),
                                textAlign: TextAlign.center,
                                style: const TextStyle(
                                    color: Colors.black54, fontSize: 15),
                              ),
                            ),
                          )
                        : LayoutBuilder(builder: (context, constraints) {
                            final bubbleWidth = (constraints.maxWidth * .78)
                                .clamp(230.0, 560.0);
                            return ListView.builder(
                              controller: scroll,
                              padding:
                                  const EdgeInsets.fromLTRB(16, 20, 16, 20),
                              itemCount:
                                  messages.length + (error == null ? 0 : 1),
                              itemBuilder: (_, i) {
                                if (i == messages.length) {
                                  return Padding(
                                    padding: const EdgeInsets.only(bottom: 12),
                                    child: Text(error!,
                                        textAlign: TextAlign.center,
                                        style: const TextStyle(
                                            color: Colors.red, fontSize: 13)),
                                  );
                                }
                                final message = messages[i];
                                final isMe =
                                    message['senderId']?.toString() == userId ||
                                        message['senderName'] == 'You';
                                final sender = isMe
                                    ? l.get('you')
                                    : (message['senderName']?.toString() ??
                                        widget.peerName);
                                final text = message['body']?.toString() ?? '';
                                return Align(
                                  alignment: isMe
                                      ? Alignment.centerRight
                                      : Alignment.centerLeft,
                                  child: Container(
                                    constraints:
                                        BoxConstraints(maxWidth: bubbleWidth),
                                    margin: const EdgeInsets.only(bottom: 12),
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 15, vertical: 12),
                                    decoration: BoxDecoration(
                                      color: isMe
                                          ? orange
                                          : Theme.of(c).colorScheme.surface,
                                      borderRadius: BorderRadius.only(
                                        topLeft: const Radius.circular(18),
                                        topRight: const Radius.circular(18),
                                        bottomLeft:
                                            Radius.circular(isMe ? 18 : 5),
                                        bottomRight:
                                            Radius.circular(isMe ? 5 : 18),
                                      ),
                                      boxShadow: [
                                        BoxShadow(
                                            color: Colors.black
                                                .withValues(alpha: .045),
                                            blurRadius: 8,
                                            offset: const Offset(0, 2)),
                                      ],
                                    ),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(sender,
                                            style: TextStyle(
                                                fontSize: 11,
                                                fontWeight: FontWeight.w800,
                                                color: isMe
                                                    ? Colors.white70
                                                    : orange)),
                                        const SizedBox(height: 4),
                                        if (text.isNotEmpty)
                                          Text(text,
                                              style: TextStyle(
                                                  color: isMe
                                                      ? Colors.white
                                                      : Theme.of(c)
                                                          .colorScheme
                                                          .onSurface,
                                                  height: 1.4)),
                                        if (message['attachmentUrl']
                                                is String &&
                                            (message['attachmentUrl'] as String)
                                                .isNotEmpty) ...[
                                          if (text.isNotEmpty)
                                            const SizedBox(height: 8),
                                          _ChatAttachment(
                                              url: message['attachmentUrl']
                                                  .toString(),
                                              mimeType:
                                                  message['attachmentMimeType']
                                                          ?.toString() ??
                                                      ''),
                                        ],
                                        if (message['createdAt'] != null) ...[
                                          const SizedBox(height: 5),
                                          Align(
                                            alignment: Alignment.centerRight,
                                            child: Text(
                                                _messageTime(
                                                    message['createdAt']),
                                                style: TextStyle(
                                                    fontSize: 10,
                                                    color: isMe
                                                        ? Colors.white70
                                                        : Theme.of(c)
                                                            .colorScheme
                                                            .onSurfaceVariant)),
                                          ),
                                        ],
                                      ],
                                    ),
                                  ),
                                );
                              },
                            );
                          }),
          ),
          Container(
            decoration: BoxDecoration(
              color: Theme.of(c).colorScheme.surface,
              boxShadow: [
                BoxShadow(
                    color: Colors.black.withValues(alpha: .05),
                    blurRadius: 10,
                    offset: const Offset(0, -3)),
              ],
            ),
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 900),
                child:
                    Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                  Expanded(
                    child: TextField(
                      controller: body,
                      enabled: !sending,
                      minLines: 1,
                      maxLines: 4,
                      maxLength: 4000,
                      textCapitalization: TextCapitalization.sentences,
                      keyboardType: TextInputType.multiline,
                      decoration: InputDecoration(
                        hintText: l.get('write_message'),
                        counterText: '',
                        prefixIcon:
                            const Icon(Icons.chat_bubble_outline, size: 19),
                      ),
                      onSubmitted: (_) => send(),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: IconButton(
                      tooltip: 'Attach image or video',
                      onPressed: sending ? null : _chooseAttachment,
                      icon: const Icon(Icons.add_photo_alternate_outlined,
                          color: orange),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: IconButton.filled(
                      tooltip: l.get('send_message'),
                      onPressed: sending ? null : send,
                      style: IconButton.styleFrom(
                          backgroundColor: orange,
                          foregroundColor: Colors.white,
                          minimumSize: const Size(48, 48)),
                      icon: sending
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                  strokeWidth: 2, color: Colors.white),
                            )
                          : const Icon(Icons.send_rounded, size: 20),
                    ),
                  ),
                ]),
              ),
            ),
          ),
        ]),
      ),
    );
  }

  String _messageTime(dynamic value) {
    final date = DateTime.tryParse(value?.toString() ?? '')?.toLocal();
    if (date == null) return '';
    return TimeOfDay.fromDateTime(date).format(context);
  }
}

class _ChatAttachment extends StatefulWidget {
  final String url, mimeType;
  const _ChatAttachment({required this.url, required this.mimeType});
  @override
  State<_ChatAttachment> createState() => _ChatAttachmentState();
}

class _ChatAttachmentState extends State<_ChatAttachment> {
  VideoPlayerController? _controller;
  @override
  void initState() {
    super.initState();
    if (widget.mimeType.startsWith('video/')) {
      _controller = VideoPlayerController.networkUrl(Uri.parse(widget.url))
        ..initialize().then((_) {
          if (mounted) setState(() {});
        });
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.mimeType.startsWith('video/')) {
      final c = _controller;
      return ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: GestureDetector(
              onTap: () => c?.value.isPlaying == true ? c?.pause() : c?.play(),
              child: Stack(alignment: Alignment.center, children: [
                Container(width: 250, height: 170, color: Colors.black12),
                if (c?.value.isInitialized == true)
                  SizedBox(width: 250, height: 170, child: VideoPlayer(c!)),
                if (c?.value.isPlaying != true)
                  const CircleAvatar(
                      backgroundColor: Colors.black54,
                      child: Icon(Icons.play_arrow, color: Colors.white))
              ])));
    }
    return ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: Image.network(widget.url,
            width: 250,
            height: 200,
            fit: BoxFit.cover,
            errorBuilder: (_, __, ___) => Container(
                width: 250,
                height: 80,
                color: Colors.black12,
                child:
                    const Center(child: Icon(Icons.broken_image_outlined)))));
  }
}
