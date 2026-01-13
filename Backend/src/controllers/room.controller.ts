import { Room } from '../entities/room.entity';
import { User } from '../entities/user.entity';
import { In } from 'typeorm';
import { io } from '../socket';
import { Message } from '../entities/message.entity';

export const Rooms = async (req, res) => {
  const user = req['user'];
  const name = req.query.name || '';
  let query = Room.createQueryBuilder('r')
    .innerJoin('room_members_user', 'm', 'r.id = m.roomId')
    .where('m.userId = :id', { id: user.id });

  if (name != '') {
    query = query.andWhere(`title LIKE '%${name}%'`);
  }

  const rooms = await query.getMany();

  for (let i = 0; i < rooms.length; i++) {
    rooms[i]['last_message'] = await Message.findOne({
      where: {
        room: { id: rooms[i].id },
      },
      order: { created_at: 'DESC' },
    });
  }

  res.send(rooms);
};

export const CreateRoom = async (req, res) => {
  const user = req['user'];

  const room = Room.create({
    title: req.body.title,
  });

  const members = await User.find({ where: { id: In(req.body.members) } });
  room.members = [...members, user];
  const r = await room.save();

  io.on('connection', (socket) => {
    socket.join(`room:${r.id}`);
  });

  res.send(room);
};

export const UpdateRoom = async (req, res) => {
  const user = req['user'];
  const room = await Room.findOne({
    where: { id: req['room'].id },
    relations: ['members'],
  });

  // 檢查用戶是否是房間成員
  const isMember = room.members.some((m) => m.id === user.id);
  if (!isMember) {
    return res.status(403).send({
      message: '您不是該房間的成員',
    });
  }

  if (req.body.title) {
    room.title = req.body.title;
  }

  await room.save();

  // 通知房間成員
  io.to(`room:${room.id}`).emit('room_updated', room);
  io.emit('room_updated', room);

  res.send(room);
};

export const DeleteRoom = async (req, res) => {
  const user = req['user'];
  const room = await Room.findOne({
    where: { id: req['room'].id },
    relations: ['members'],
  });

  // 檢查用戶是否是房間成員
  const isMember = room.members.some((m) => m.id === user.id);
  if (!isMember) {
    return res.status(403).send({
      message: '您不是該房間的成員',
    });
  }

  // 通知所有成員房間已刪除
  io.to(`room:${room.id}`).emit('room_deleted', room.id);
  io.emit('room_deleted', room.id);

  await room.remove();

  res.send({ success: true });
};

export const LeaveRoom = async (req, res) => {
  const user = req['user'];
  const room = await Room.findOne({
    where: { id: req['room'].id },
    relations: ['members'],
  });

  // 從成員列表中移除當前用戶
  room.members = room.members.filter((m) => m.id !== user.id);
  await room.save();

  // 通知房間成員
  io.to(`room:${room.id}`).emit('member_left', {
    userId: user.id,
    roomId: room.id,
  });
  io.emit('member_left', { userId: user.id, roomId: room.id });

  res.send({ success: true });
};

export const UpdateRoomMembers = async (req, res) => {
  const user = req['user'];
  const room = await Room.findOne({
    where: { id: req['room'].id },
    relations: ['members'],
  });

  // 檢查用戶是否是房間成員
  const isMember = room.members.some((m) => m.id === user.id);
  if (!isMember) {
    return res.status(403).send({
      message: '您不是該房間的成員',
    });
  }

  const { action, memberIds } = req.body; // action: 'add' | 'remove', memberIds: number[]

  if (action === 'add') {
    const newMembers = await User.find({ where: { id: In(memberIds) } });
    const existingMemberIds = room.members.map((m) => m.id);
    const membersToAdd = newMembers.filter(
      (m) => !existingMemberIds.includes(m.id)
    );
    room.members = [...room.members, ...membersToAdd];
  } else if (action === 'remove') {
    room.members = room.members.filter((m) => !memberIds.includes(m.id));
  }

  await room.save();

  // 重新載入房間以獲取完整的 members 關係
  const updatedRoom = await Room.findOne({
    where: { id: room.id },
    relations: ['members'],
  });

  // 通知房間成員
  io.to(`room:${room.id}`).emit('room_updated', updatedRoom);
  io.emit('room_updated', updatedRoom);

  res.send(updatedRoom);
};
