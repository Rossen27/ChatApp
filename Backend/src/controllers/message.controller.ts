import { io } from '../socket';
import { Message } from '../entities/message.entity';
import multer from 'multer';
import { extname } from 'path';

export const Messages = async (req, res) => {
  const room = req['room'];
  const take = parseInt(req.query.take || '50'); // 默認獲取 50 條消息
  const page = parseInt(req.query.page || '1');
  const [messages, total] = await Message.findAndCount({
    where: { room },
    relations: ['sender'],
    skip: (page - 1) * take,
    take,
    order: { created_at: 'ASC' }, // 改為 ASC，從舊到新排序
  });

  res.send({
    messages, // 已經按時間正序排列，不需要再次排序
    total,
    room,
  });
};

export const SendMessage = async (req, res) => {
  const user = req['user'];
  const room = req['room'];

  const message = await Message.save({
    sender: user,
    room,
    content: req.body.content,
  });

  // 重新載入消息以獲取完整的關係（包括 sender）
  const fullMessage = await Message.findOne({
    where: { id: message.id },
    relations: ['sender'],
  });

  // 發送到特定房間
  io.to(`room:${room.id}`).emit('message', fullMessage, room);
  // 同時廣播給所有連接（用於更新房間列表）
  io.emit('message', fullMessage, room);

  res.send('success');
};

export const SendImage = async (req, res) => {
  const user = req['user'];
  const room = req['room'];

  const storage = multer.diskStorage({
    destination: './uploads',
    filename(_, file, callback) {
      const randomName = Math.random().toString(20).substring(2, 12);
      return callback(null, `${randomName}${extname(file.originalname)}`);
    },
  });

  const upload = multer({ storage }).single('image');

  upload(req, res, async (err) => {
    if (err) {
      return res.send(400).send(err);
    }

    const message = await Message.save({
      sender: user,
      room,
      content: `http://localhost:8000/api/images/${req.file.filename}`,
      type: 'image',
    });

    // 重新載入消息以獲取完整的關係（包括 sender）
    const fullMessage = await Message.findOne({
      where: { id: message.id },
      relations: ['sender'],
    });

    // 發送到特定房間
    io.to(`room:${room.id}`).emit('message', fullMessage, room);
    // 同時廣播給所有連接（用於更新房間列表）
    io.emit('message', fullMessage, room);

    res.send(message);
  });
};

export const UpdateMessage = async (req, res) => {
  const user = req['user'];
  const room = req['room'];
  const messageId = parseInt(req.params.message);

  const message = await Message.findOne({
    where: { id: messageId, room },
    relations: ['sender'],
  });

  if (!message) {
    return res.status(404).send({
      message: '消息不存在',
    });
  }

  // 檢查是否是消息發送者
  if (message.sender.id !== user.id) {
    return res.status(403).send({
      message: '您只能編輯自己的消息',
    });
  }

  if (req.body.content) {
    message.content = req.body.content;
    await message.save();
  }

  // 重新載入消息以獲取完整的關係
  const fullMessage = await Message.findOne({
    where: { id: message.id },
    relations: ['sender'],
  });

  // 通知房間成員消息已更新
  io.to(`room:${room.id}`).emit('message_updated', fullMessage, room);
  io.emit('message_updated', fullMessage, room);

  res.send(fullMessage);
};

export const DeleteMessage = async (req, res) => {
  const user = req['user'];
  const room = req['room'];
  const messageId = parseInt(req.params.message);

  const message = await Message.findOne({
    where: { id: messageId, room },
    relations: ['sender'],
  });

  if (!message) {
    return res.status(404).send({
      message: '消息不存在',
    });
  }

  // 檢查是否是消息發送者
  if (message.sender.id !== user.id) {
    return res.status(403).send({
      message: '您只能刪除自己的消息',
    });
  }

  await message.remove();

  // 通知房間成員消息已刪除
  io.to(`room:${room.id}`).emit(
    'message_deleted',
    { messageId, roomId: room.id },
    room
  );
  io.emit('message_deleted', { messageId, roomId: room.id }, room);

  res.send({ success: true });
};
