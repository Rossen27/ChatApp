import {Server} from "socket.io";

export const io = new Server(8080, {
    cors: {
        origin: '*'
    }
})

io.on('connect', (socket) => {
    console.log(`Connected ${socket.id}`);

    // 處理加入房間
    socket.on('join_room', (roomId) => {
        socket.join(roomId);
        console.log(`Socket ${socket.id} joined room: ${roomId}`);
    });

    // 處理離開房間
    socket.on('leave_room', (roomId) => {
        socket.leave(roomId);
        console.log(`Socket ${socket.id} left room: ${roomId}`);
    });

    socket.on('disconnect', () => {
        console.log(`Disconnected ${socket.id}`);
    })

    socket.on('message', (msg) => {
        console.log(`Message: ${msg}`);
    })
})