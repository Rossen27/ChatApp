import express, {Router} from "express";
import {Messages, SendImage, SendMessage, UpdateMessage, DeleteMessage} from "./controllers/message.controller";
import {GetUser, Login, Register, UpdateUser} from "./controllers/auth.controller";
import {AuthMiddleware} from "./middlewares/auth.middleware";
import {Users} from "./controllers/user.controller";
import {CreateRoom, Rooms, UpdateRoom, DeleteRoom, LeaveRoom, UpdateRoomMembers} from "./controllers/room.controller";
import {RoomMiddleware} from "./middlewares/room.middleware";


export const routes = (router: Router) => {
    router.post('/api/register', Register)
    router.post('/api/login', Login)
    router.get('/api/user', AuthMiddleware, GetUser)
    router.put('/api/user', AuthMiddleware, UpdateUser)
    router.get('/api/users', AuthMiddleware, Users)
    router.use('/api/images', express.static('./uploads'))
    
    // 房間相關路由
    router.get('/api/rooms', AuthMiddleware, Rooms)
    router.post('/api/rooms', AuthMiddleware, CreateRoom)
    router.put('/api/rooms/:room', AuthMiddleware, RoomMiddleware, UpdateRoom)
    router.delete('/api/rooms/:room', AuthMiddleware, RoomMiddleware, DeleteRoom)
    router.post('/api/rooms/:room/leave', AuthMiddleware, RoomMiddleware, LeaveRoom)
    router.put('/api/rooms/:room/members', AuthMiddleware, RoomMiddleware, UpdateRoomMembers)
    
    // 消息相關路由
    router.get('/api/rooms/:room/messages', AuthMiddleware, RoomMiddleware, Messages)
    router.post('/api/rooms/:room/messages', AuthMiddleware, RoomMiddleware, SendMessage)
    router.put('/api/rooms/:room/messages/:message', AuthMiddleware, RoomMiddleware, UpdateMessage)
    router.delete('/api/rooms/:room/messages/:message', AuthMiddleware, RoomMiddleware, DeleteMessage)
    router.post('/api/rooms/:room/images', AuthMiddleware, RoomMiddleware, SendImage)
}