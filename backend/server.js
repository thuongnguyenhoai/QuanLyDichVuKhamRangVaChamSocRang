import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from "url";
import authRoutes from "./routes/auth.js";
import lichhenRoutes from "./routes/lichhen.js";
import hosokhamRoutes from "./routes/hosokham.js";
import danhgiaRoutes from "./routes/danhgia.js";
import benhnhanRoutes from "./routes/benhnhan.js";
import bacsiRoutes from "./routes/bacsi.js";
import dichvuRoutes from "./routes/dichvu.js";
import lichlamviecRoutes from "./routes/lichlamviec.js";
import adminRoutes from "./routes/admin.js";
import hoadonRoutes from "./routes/hoadon.js";

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' })); // Tăng giới hạn lên 10MB để xử lý ảnh base64
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

// --- Phục vụ frontend tĩnh ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, "../frontend")));

// --- API backend ---
app.use("/api/auth", authRoutes);
app.use("/api/lichhen", lichhenRoutes);
app.use("/api/hosokham", hosokhamRoutes);
app.use("/api/danhgia", danhgiaRoutes);
app.use("/api/benhnhan", benhnhanRoutes);
app.use("/api/bacsi", bacsiRoutes);
app.use("/api/dichvu", dichvuRoutes);
app.use("/api/lichlamviec", lichlamviecRoutes);
app.use("/api/lich-lam-viec", lichlamviecRoutes); // Alias để hỗ trợ cả 2 format
app.use("/api/admin", adminRoutes);
app.use("/api/hoadon", hoadonRoutes);
// --- Trang mặc định: Đăng nhập ---
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/pages/auth/dangnhap.html"));
});

const PORT = 5000;
app.listen(PORT, () => console.log(`server đang chạy tại http://localhost:${PORT}`));
