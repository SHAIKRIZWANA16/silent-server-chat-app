const http = require('http');
const express = require('express');
const socketio = require('socket.io');
const cors = require('cors');

const { addUser, removeUser, getUser, getUsersInRoom } = require('./users');
const router = require('./router');

const app = express();
const server = http.createServer(app);

const io = socketio(server, {
  cors: {
    origin: '*', // For development, allow all origins; restrict in production
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(router);

// Optional: simple route for browser check
app.get('/', (req, res) => {
  res.send('<h1>Chat Server Running</h1><p>Connect via Socket.io client.</p>');
});

io.on('connection', (socket) => {
  console.log('New connection:', socket.id);

  socket.on('join', ({ name, room }, callback) => {
    const { error, user } = addUser({ id: socket.id, name, room });

    if (error) return callback(error);

    socket.join(user.room);

    socket.emit('message', {
      user: 'admin',
      text: `Welcome ${user.name} to room ${user.room}!`,
    });

    socket.broadcast.to(user.room).emit('message', {
      user: 'admin',
      text: `${user.name} has joined!`,
    });

    io.to(user.room).emit('roomData', {
      room: user.room,
      users: getUsersInRoom(user.room),
    });

    callback();
  });

  socket.on('sendMessage', (message, callback) => {
    const user = getUser(socket.id);

    if (user) {
      io.to(user.room).emit('message', {
        user: user.name,
        text: message,
      });
    }

    callback();
  });

  socket.on('disconnect', () => {
    const user = removeUser(socket.id);

    if (user) {
      io.to(user.room).emit('message', {
        user: 'admin',
        text: `${user.name} has left.`,
      });

      io.to(user.room).emit('roomData', {
        room: user.room,
        users: getUsersInRoom(user.room),
      });
    }

    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 0;  // 0 means OS assigns a free port

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${server.address().port}`);
});
