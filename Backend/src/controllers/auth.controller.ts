import { User } from '../entities/user.entity';
import bcryptjs from 'bcryptjs';
import { sign, verify } from 'jsonwebtoken';

export const Register = async (req, res) => {
  const { password, password_confirm, ...body } = req.body;

  if (password !== password_confirm) {
    return res.status(400).send({
      message: '密碼不匹配',
    });
  }

  const user = await User.save({
    ...body,
    password: await bcryptjs.hash(password, 10),
  });

  res.send(user);
};

export const Login = async (req, res) => {
  const user = await User.findOne({
    where: { email: req.body.email },
    select: ['id', 'password'],
  });

  if (!user) {
    return res.status(400).send({
      message: '憑證無效',
    });
  }

  if (!(await bcryptjs.compare(req.body.password, user.password))) {
    return res.status(400).send({
      message: '憑證無效',
    });
  }

  const jwt = sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  res.send({
    jwt,
  });
};

export const GetUser = async (req, res) => {
  res.send(req["user"]);
}

export const UpdateUser = async (req, res) => {
  const user: User = req["user"];

  user.first_name = req.body.first_name
  user.last_name = req.body.last_name
  user.email = req.body.email
  if (req.body.password) {
      if (req.body.password !== req.body.password_confirm) {
          return res.status(400).send({
              message: "密碼不匹配"
          })
      }
      user.password = await bcryptjs.hash(req.body.password, 10)
  }
  await user.save()

  res.send(user);
}