const express = require("express");
const http = require("http");
const cors = require("cors");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const { dbConnect } = require("./utiles/db");
require("dotenv").config();
const swaggerUi = require("swagger-ui-express");
const swaggerSpecs = require("./swagger");
const app = express();
const server = http.createServer(app);
const mode = process.env.NODE_ENV || "development";
const PORT = process.env.PORT || 5000;

// Middleware
// Replace your cors(...) line with:
app.use(
  cors({
    origin: [
      "http://localhost:4200","http://localhost:3001","http://localhost:3000"
    ],
    credentials: true,
    exposedHeaders: ["set-cookie"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
  })
);


app.use(bodyParser.json());
app.use(cookieParser());

// Socket.IO setup
const io = require("socket.io")(server, {
    cors: {
      origin:["http://localhost:4200","http://localhost:3001","http://localhost:3000"],
      methods: ["GET", "POST"],
      withCredentials: true,
      transports: ['websocket', 'polling']
    }
  });

// State storage
let allCustomer = [];
let allSeller = [];
let admin = {};

// User/seller tracking functions
const addUser = (customerId, socketId, userInfo) => {
  if (!allCustomer.some((u) => u.customerId === customerId)) {
    allCustomer.push({ customerId, socketId, userInfo });
  }
};

const addSeller = (sellerId, socketId, userInfo) => {
  if (!allSeller.some((u) => u.sellerId === sellerId)) {
    allSeller.push({ sellerId, socketId, userInfo });
  }
};

const findCustomer = (customerId) =>
  allCustomer.find((c) => c.customerId === customerId);

const findSeller = (sellerId) =>
  allSeller.find((s) => s.sellerId === sellerId);

const removeUser = (socketId) => {
  allCustomer = allCustomer.filter((c) => c.socketId !== socketId);
  allSeller = allSeller.filter((s) => s.socketId !== socketId);
};

const removeAdmin = (socketId) => {
  if (admin.socketId === socketId) {
    admin = {};
  }
};

// Socket.IO events
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("add_user", (customerId, userInfo) => {
    addUser(customerId, socket.id, userInfo);
    io.emit("activeSeller", allSeller);
    io.emit("activeCustomer", allCustomer);
  });

  socket.on("add_seller", (sellerId, userInfo) => {
    addSeller(sellerId, socket.id, userInfo);
    io.emit("activeSeller", allSeller);
    io.emit("activeCustomer", allCustomer);
    io.emit("activeAdmin", { status: true });
  });

  socket.on("add_admin", (adminInfo) => {
    delete adminInfo.email;
    admin = { ...adminInfo, socketId: socket.id };
    io.emit("activeSeller", allSeller);
    io.emit("activeAdmin", { status: true });
  });

  socket.on("send_seller_message", (msg) => {
    const customer = findCustomer(msg.receverId);
    if (customer) {
      socket.to(customer.socketId).emit("seller_message", msg);
    }
  });

  socket.on("send_customer_message", (msg) => {
    const seller = findSeller(msg.receverId);
    if (seller) {
      socket.to(seller.socketId).emit("customer_message", msg);
    }
  });

  socket.on("send_message_admin_to_seller", (msg) => {
    const seller = findSeller(msg.receverId);
    if (seller) {
      socket.to(seller.socketId).emit("receved_admin_message", msg);
    }
  });

  socket.on("send_message_seller_to_admin", (msg) => {
    if (admin.socketId) {
      socket.to(admin.socketId).emit("receved_seller_message", msg);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    removeUser(socket.id);
    removeAdmin(socket.id);
    io.emit("activeAdmin", { status: false });
    io.emit("activeSeller", allSeller);
    io.emit("activeCustomer", allCustomer);
  });
});

// Routes
app.use("/api", require("./routes/chatRoutes"));
app.use("/api", require("./routes/paymentRoutes"));
app.use("/api", require("./routes/bannerRoutes"));
app.use("/api", require("./routes/dashboard/dashboardIndexRoutes"));
app.use("/api/home", require("./routes/home/homeRoutes"));
app.use("/api", require("./routes/order/orderRoutes"));
app.use("/api", require("./routes/home/cardRoutes"));
app.use("/api", require("./routes/authRoutes"));
app.use("/api", require("./routes/home/customerAuthRoutes"));
app.use("/api", require("./routes/dashboard/sellerRoutes"));
app.use("/api", require("./routes/dashboard/categoryRoutes"));
app.use("/api", require("./routes/dashboard/productRoutes"));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpecs));
app.get("/", (req, res) => res.send("Hello World!"));
app.get("/test", (req, res) => res.send("Hello World!"));
// Connect to DB and start server
dbConnect();

server.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
