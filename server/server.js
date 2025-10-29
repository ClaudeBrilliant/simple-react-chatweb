const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
	cors: { origin: true }
});

app.use(express.json());
app.use(cors());

const SECRET = process.env.JWT_SECRET || 'dev-secret';

// In-memory stores (for demo / development only)
const users = new Map(); // userId -> { username, socketId, token }
const messages = []; // array of message objects

function makeId() { return Math.random().toString(36).slice(2, 9); }

app.post('/login', (req, res) => {
	const { username } = req.body || {};
	if (!username) return res.status(400).json({ error: 'username required' });
	const userId = makeId();
	const token = jwt.sign({ userId, username }, SECRET);
	users.set(userId, { username, socketId: null, token });
	return res.json({ token, userId, username });
});

io.on('connection', (socket) => {
	// authenticate via token passed in handshake.auth
	const token = socket.handshake.auth && socket.handshake.auth.token;
	let user = null;
	if (token) {
		try {
			const payload = jwt.verify(token, SECRET);
			user = { userId: payload.userId, username: payload.username };
			const stored = users.get(user.userId) || {};
			stored.username = user.username;
			stored.socketId = socket.id;
			users.set(user.userId, stored);
		} catch (e) {
			// invalid token, ignore — still allow connection as anonymous
			user = null;
		}
	}

	socket.join('global');

	// announce current users list
	io.emit('users:list', Array.from(users.entries()).map(([id, info]) => ({ userId: id, ...info })));
	if (user) io.emit('user:joined', { userId: user.userId, username: user.username });

	// send recent messages
	socket.emit('messages:history', { messages: messages.slice(-50) });

	socket.on('message:send', (data, ack) => {
		// data: { room, text, type, file }
		const msg = {
			id: makeId(),
			room: data.room || 'global',
			from: user ? user.userId : null,
			fromName: user ? user.username : 'Anonymous',
			text: data.text || null,
			type: data.type || 'text',
			file: data.file || null,
			reactions: {},
			readBy: [],
			ts: Date.now()
		};
		messages.push(msg);
		io.to(msg.room).emit('message:new', msg);
		if (typeof ack === 'function') ack({ ok: true, id: msg.id });
	});

	socket.on('typing', (data) => {
		// broadcast to others in room
		const room = data.room || 'global';
		socket.to(room).emit('typing', { userId: user ? user.userId : null, username: user ? user.username : 'Anonymous', isTyping: !!data.isTyping });
	});

	socket.on('message:react', ({ messageId, reaction }) => {
		const msg = messages.find(m => m.id === messageId);
		if (!msg) return;
		msg.reactions[reaction] = (msg.reactions[reaction] || 0) + 1;
		io.emit('message:reaction', { messageId, reactions: msg.reactions });
	});

	socket.on('message:read', (data) => {
		const msg = messages.find(m => m.id === data.messageId);
		if (!msg || !user) return;
		if (!msg.readBy.includes(user.userId)) {
			msg.readBy.push(user.userId);
			// notify sender if online
			if (msg.from) {
				const sender = users.get(msg.from);
				if (sender && sender.socketId) io.to(sender.socketId).emit('message:read', { messageId: msg.id, by: user.userId });
			}
		}
	});

	socket.on('messages:history', ({ room = 'global', beforeId = null, limit = 20 } = {}, ack) => {
		let roomMessages = messages.filter(m => m.room === room);
		if (beforeId) {
			const idx = roomMessages.findIndex(m => m.id === beforeId);
			if (idx >= 0) roomMessages = roomMessages.slice(0, idx);
		}
		const page = roomMessages.slice(-limit);
		if (typeof ack === 'function') ack({ messages: page });
	});

	socket.on('disconnect', () => {
		if (user) {
			const stored = users.get(user.userId);
			if (stored) {
				stored.socketId = null;
				users.set(user.userId, stored);
			}
			io.emit('user:left', { userId: user.userId, username: user.username });
			io.emit('users:list', Array.from(users.entries()).map(([id, info]) => ({ userId: id, ...info })));
		}
	});
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log('Server listening on', PORT));