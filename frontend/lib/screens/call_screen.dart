import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../core/theme.dart';

class CallScreen extends StatefulWidget {
  final String threadId;
  final String peerName;
  final String apiBase;
  final String token;
  final bool video;
  final bool initiator;
  const CallScreen({super.key, required this.threadId, required this.peerName, required this.apiBase, required this.token, required this.video, required this.initiator});
  @override State<CallScreen> createState() => _CallScreenState();
}

class _CallScreenState extends State<CallScreen> {
  final local = RTCVideoRenderer();
  final remote = RTCVideoRenderer();
  io.Socket? socket;
  RTCPeerConnection? peer;
  MediaStream? stream;
  bool connected = false, muted = false, cameraOff = false, speaker = true;
  String status = 'Connecting…';
  bool _closing = false;
  final List<RTCIceCandidate> _pendingIce = [];

  @override void initState() { super.initState(); unawaited(_connect()); }

  Future<void> _connect() async {
    await local.initialize(); await remote.initialize();
    final origin = widget.apiBase.replaceFirst(RegExp(r'/api/?$'), '');
    final s = io.io('$origin/realtime', <String,dynamic>{'transports':['websocket'],'auth':{'token':widget.token},'autoConnect':true});
    socket = s;
    s.onConnect((_) {
      s.emit('thread:join', {'threadId':widget.threadId});
      if (widget.initiator) {
        s.emit('call:invite', {'threadId':widget.threadId,'type':widget.video?'video':'audio'});
        if (mounted) setState(() => status = 'Calling ${widget.peerName}…');
      } else {
        s.emit('call:accept', {'threadId':widget.threadId});
        if (mounted) setState(() => status = 'Joining call…');
      }
    });
    s.on('call:accepted', (_) { if (widget.initiator) unawaited(_startPeer(makeOffer:true)); });
    s.on('call:signal', (value) => unawaited(_onSignal(value)));
    s.on('call:ended', (_) => _close(remoteEnded:true));
    s.on('call:rejected', (_) => _close(remoteEnded:true));
    s.onConnectError((_) { if (mounted) setState(() => status = 'Could not connect to calls.'); });
  }

  Future<void> _startPeer({required bool makeOffer}) async {
    if (peer != null || _closing) return;
    try {
      final pc = await createPeerConnection({'iceServers':[{'urls':'stun:stun.l.google.com:19302'}]});
      peer = pc;
      pc.onIceCandidate = (candidate) {
        final c = candidate.candidate;
        if (c != null && c.isNotEmpty) socket?.emit('call:signal', {'threadId':widget.threadId,'signal':{'type':'ice','candidate':c,'sdpMid':candidate.sdpMid,'sdpMLineIndex':candidate.sdpMLineIndex}});
      };
      pc.onTrack = (event) { if (event.streams.isNotEmpty) { remote.srcObject = event.streams.first; if (mounted) setState(() { connected = true; status = 'In call'; }); } };
      pc.onConnectionState = (state) { if (state == RTCPeerConnectionState.RTCPeerConnectionStateConnected && mounted) setState(() { connected = true; status = 'In call'; }); };
      final media = await navigator.mediaDevices.getUserMedia({'audio':true,'video':widget.video ? {'facingMode':'user'} : false});
      stream = media; local.srcObject = media;
      for (final track in media.getTracks()) { await pc.addTrack(track, media); }
      if (makeOffer) {
        final offer = await pc.createOffer(); await pc.setLocalDescription(offer);
        socket?.emit('call:signal', {'threadId':widget.threadId,'signal':{'type':'offer','sdp':offer.sdp}});
        if (mounted) setState(() => status = 'Waiting for answer…');
      }
    } catch (_) { if (mounted) setState(() => status = 'Allow camera and microphone, then try again.'); }
  }

  Future<void> _onSignal(dynamic payload) async {
    if (payload is! Map || payload['signal'] is! Map) return;
    final signal = Map<String,dynamic>.from(payload['signal'] as Map);
    if (signal['type'] == 'offer') {
      await _startPeer(makeOffer:false);
      final pc = peer; if (pc == null) return;
      await pc.setRemoteDescription(RTCSessionDescription(signal['sdp'] as String?, 'offer'));
      for (final candidate in _pendingIce) { await pc.addCandidate(candidate); }
      _pendingIce.clear();
      final answer = await pc.createAnswer(); await pc.setLocalDescription(answer);
      socket?.emit('call:signal', {'threadId':widget.threadId,'signal':{'type':'answer','sdp':answer.sdp}});
      if (mounted) setState(() => status = 'Connecting…');
    } else if (signal['type'] == 'answer') {
      await peer?.setRemoteDescription(RTCSessionDescription(signal['sdp'] as String?, 'answer'));
      for (final candidate in _pendingIce) { await peer?.addCandidate(candidate); }
      _pendingIce.clear();
    } else if (signal['type'] == 'ice') {
      final candidate = RTCIceCandidate(signal['candidate'] as String?, signal['sdpMid'] as String?, (signal['sdpMLineIndex'] as num?)?.toInt());
      if (await peer?.getRemoteDescription() == null) { _pendingIce.add(candidate); } else { await peer?.addCandidate(candidate); }
    }
  }

  Future<void> _toggle(String kind) async {
    if (kind == 'audio') { muted = !muted; for (final t in stream?.getAudioTracks() ?? <MediaStreamTrack>[]) { t.enabled = !muted; } }
    if (kind == 'video') { cameraOff = !cameraOff; for (final t in stream?.getVideoTracks() ?? <MediaStreamTrack>[]) { t.enabled = !cameraOff; } }
    if (kind == 'speaker') { speaker = !speaker; await Helper.setSpeakerphoneOn(speaker); }
    if (kind == 'flip') { final tracks=stream?.getVideoTracks() ?? []; if(tracks.isNotEmpty) await Helper.switchCamera(tracks.first); }
    setState(() {});
  }

  Future<void> _close({bool remoteEnded=false}) async {
    if (_closing) return; _closing = true;
    if (!remoteEnded) socket?.emit('call:end', {'threadId':widget.threadId});
    await stream?.dispose(); await peer?.close(); socket?.disconnect(); socket?.dispose();
    await local.dispose(); await remote.dispose();
    if (mounted) Navigator.of(context).pop();
  }
  @override void dispose() { if (!_closing) { socket?.emit('call:end', {'threadId':widget.threadId}); socket?.disconnect(); socket?.dispose(); unawaited(stream?.dispose()); unawaited(peer?.close()); unawaited(local.dispose()); unawaited(remote.dispose()); } super.dispose(); }

  @override Widget build(BuildContext context) => Scaffold(backgroundColor: const Color(0xff101623), appBar: AppBar(title: Text(widget.video ? 'Video call' : 'Audio call'), backgroundColor: const Color(0xff101623)), body: SafeArea(child: Column(children:[Expanded(child: Stack(fit:StackFit.expand,children:[if(widget.video && remote.srcObject!=null) RTCVideoView(remote, objectFit:RTCVideoViewObjectFit.RTCVideoViewObjectFitCover) else Center(child:Column(mainAxisSize:MainAxisSize.min,children:[CircleAvatar(radius:48,backgroundColor:orange,child:Text(widget.peerName.isNotEmpty?widget.peerName[0].toUpperCase():'H',style:const TextStyle(fontSize:40,color:Colors.white))),const SizedBox(height:20),Text(widget.peerName,style:const TextStyle(color:Colors.white,fontSize:22,fontWeight:FontWeight.w800)),const SizedBox(height:8),Text(status,style:const TextStyle(color:Colors.white70))])),if(widget.video && local.srcObject!=null) Positioned(right:16,top:16,width:112,height:160,child:ClipRRect(borderRadius:BorderRadius.circular(16),child:RTCVideoView(local,mirror:true,objectFit:RTCVideoViewObjectFit.RTCVideoViewObjectFitCover))),if(widget.video && status=='Calling ${widget.peerName}…') Positioned(bottom:24,left:0,right:0,child:Text(status,textAlign:TextAlign.center,style:const TextStyle(color:Colors.white)))])),Padding(padding:const EdgeInsets.fromLTRB(12,14,12,26),child:Wrap(alignment:WrapAlignment.center,spacing:14,runSpacing:12,children:[_control(Icons.mic,muted?'Unmute':'Mute',()=>_toggle('audio'),active:muted),if(widget.video)...[_control(Icons.videocam,cameraOff?'Camera on':'Camera off',()=>_toggle('video'),active:cameraOff),_control(Icons.cameraswitch,'Flip',()=>_toggle('flip'))],_control(Icons.volume_up,speaker?'Speaker':'Earpiece',()=>_toggle('speaker'),active:!speaker),_control(Icons.call_end,'End call',()=>_close(),hangup:true)]))])));

  Widget _control(IconData icon,String label,VoidCallback action,{bool active=false,bool hangup=false}) => Column(mainAxisSize:MainAxisSize.min,children:[IconButton.filled(onPressed:action,style:IconButton.styleFrom(backgroundColor:hangup?Colors.red:active?orange:const Color(0xff30394b),foregroundColor:Colors.white,minimumSize:const Size(54,54)),icon:Icon(icon)),const SizedBox(height:4),Text(label,style:const TextStyle(color:Colors.white70,fontSize:11))]);
}
