import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma.service';
@WebSocketGateway({namespace:'/realtime',cors:{origin:process.env.CORS_ORIGINS?.split(',').map(x=>x.trim())||[]}})
export class MessagesGateway {
 @WebSocketServer() server!:Server;
 constructor(private jwt:JwtService,private prisma:PrismaService){}
 broadcastMessage(threadId:string,message:unknown){ this.server?.to(`thread:${threadId}`).emit('message:new',message); }
 async handleConnection(socket:Socket){ try { const token=(socket.handshake.auth?.token||socket.handshake.headers.authorization?.replace('Bearer ','')) as string; const p:any=await this.jwt.verifyAsync(token,{secret:process.env.JWT_ACCESS_SECRET}); const u=await this.prisma.user.findUnique({where:{id:p.sub},select:{id:true,status:true}}); if(!u||u.status!=='ACTIVE') return socket.disconnect(true); (socket as any).userId=u.id; } catch { socket.disconnect(true); } }
 @SubscribeMessage('thread:join') async join(@ConnectedSocket() socket:Socket,@MessageBody() body:{threadId:string}){ const uid=(socket as any).userId; const thread=await this.prisma.messageThread.findFirst({where:{id:body.threadId,participants:{some:{id:uid}}}}); if(!thread) return {ok:false,error:'Not a participant'}; await socket.join(`thread:${body.threadId}`); return {ok:true}; }
 @SubscribeMessage('message:send') async send(@ConnectedSocket() socket:Socket,@MessageBody() body:{threadId:string,body:string}){ const uid=(socket as any).userId; const text=(body.body||'').trim(); if(!text||text.length>5000)return {ok:false,error:'Invalid message'}; const thread=await this.prisma.messageThread.findFirst({where:{id:body.threadId,participants:{some:{id:uid}}}}); if(!thread)return {ok:false,error:'Not a participant'}; const m=await this.prisma.message.create({data:{threadId:body.threadId,senderId:uid,body:text}}); this.server.to(`thread:${body.threadId}`).emit('message:new',m); return {ok:true,message:m}; }

 private async callThread(socket:Socket, threadId:string){
  const uid=(socket as any).userId;
  if(!uid||!threadId||threadId.length>100)return null;
  return this.prisma.messageThread.findFirst({where:{id:threadId,participants:{some:{id:uid}}},select:{id:true}});
 }
 @SubscribeMessage('call:invite') async invite(@ConnectedSocket() socket:Socket,@MessageBody() body:{threadId:string,type:'audio'|'video'}){
  const thread=await this.callThread(socket,body?.threadId);
  if(!thread||!['audio','video'].includes(body?.type))return {ok:false,error:'Call unavailable'};
  socket.join(`thread:${thread.id}`);
  socket.to(`thread:${thread.id}`).emit('call:incoming',{threadId:thread.id,from:(socket as any).userId,type:body.type});
  return {ok:true};
 }
 @SubscribeMessage('call:accept') async accept(@ConnectedSocket() socket:Socket,@MessageBody() body:{threadId:string}){
  const thread=await this.callThread(socket,body?.threadId); if(!thread)return {ok:false,error:'Call unavailable'};
  socket.join(`thread:${thread.id}`); socket.to(`thread:${thread.id}`).emit('call:accepted',{threadId:thread.id}); return {ok:true};
 }
 @SubscribeMessage('call:reject') async reject(@ConnectedSocket() socket:Socket,@MessageBody() body:{threadId:string}){
  const thread=await this.callThread(socket,body?.threadId); if(!thread)return {ok:false,error:'Call unavailable'};
  socket.to(`thread:${thread.id}`).emit('call:rejected',{threadId:thread.id}); return {ok:true};
 }
 @SubscribeMessage('call:signal') async signal(@ConnectedSocket() socket:Socket,@MessageBody() body:{threadId:string,signal:Record<string,unknown>}){
  const thread=await this.callThread(socket,body?.threadId);
  if(!thread||!body?.signal||!['offer','answer','ice'].includes(String(body.signal.type)))return {ok:false,error:'Call signal unavailable'};
  socket.to(`thread:${thread.id}`).emit('call:signal',{threadId:thread.id,from:(socket as any).userId,signal:body.signal}); return {ok:true};
 }
 @SubscribeMessage('call:end') async end(@ConnectedSocket() socket:Socket,@MessageBody() body:{threadId:string}){
  const thread=await this.callThread(socket,body?.threadId); if(!thread)return {ok:false,error:'Call unavailable'};
  socket.to(`thread:${thread.id}`).emit('call:ended',{threadId:thread.id}); return {ok:true};
 }
}
