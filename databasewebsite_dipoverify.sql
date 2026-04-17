-- phpMyAdmin SQL Dump
-- version 5.2.0
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Waktu pembuatan: 13 Apr 2026 pada 17.28
-- Versi server: 10.4.27-MariaDB
-- Versi PHP: 8.2.0

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `dipoverify`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `jadwal`
--

CREATE TABLE `jadwal` (
  `id` int(11) NOT NULL,
  `pasien_id` int(11) DEFAULT NULL,
  `nama` varchar(100) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `nim` varchar(50) DEFAULT NULL,
  `tanggal_lahir` varchar(20) DEFAULT NULL,
  `jenis_kelamin` varchar(20) DEFAULT NULL,
  `alamat` text DEFAULT NULL,
  `tipe` varchar(50) DEFAULT NULL,
  `no` int(11) DEFAULT 1,
  `judul` varchar(100) DEFAULT NULL,
  `keluhan` text DEFAULT NULL,
  `tanggal` varchar(50) DEFAULT NULL,
  `waktu` varchar(20) DEFAULT NULL,
  `dokter` varchar(100) DEFAULT NULL,
  `status` enum('menunggu','disetujui','ditolak','selesai') DEFAULT 'menunggu',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `jadwal`
--

INSERT INTO `jadwal` (`id`, `pasien_id`, `nama`, `email`, `nim`, `tanggal_lahir`, `jenis_kelamin`, `alamat`, `tipe`, `no`, `judul`, `keluhan`, `tanggal`, `waktu`, `dokter`, `status`, `created_at`) VALUES
(3, NULL, 'Delon Tarigan', 'salmanars2022@gmail.com', '21120122140122', NULL, NULL, NULL, 'Pasien Baru', 1, 'Pasien Baru', 'Asam Lambung', '12/04/2026', '09:22', '-', 'disetujui', '2026-04-13 02:23:00'),
(5, NULL, 'Azriel Fawwaaz', 'aryasatriarejinam29@gmail.com', '21120122140122', '12/04/2026', 'Laki-laki', 'Tembalang Ngesrep', 'Pasien Baru', 2, 'Pasien Baru', 'Asam Bangettta co', '12/04/2026', '09:33', '-', 'ditolak', '2026-04-13 02:34:16');

-- --------------------------------------------------------

--
-- Struktur dari tabel `pasien`
--

CREATE TABLE `pasien` (
  `id` int(11) NOT NULL,
  `nama` varchar(100) NOT NULL,
  `nim` varchar(30) NOT NULL,
  `alamat` varchar(200) DEFAULT NULL,
  `fakultas` varchar(100) DEFAULT NULL,
  `jurusan` varchar(100) DEFAULT NULL,
  `telp` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `riwayat` varchar(20) DEFAULT '-',
  `status_aktif` enum('Menunggu','Selesai','-') DEFAULT '-',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `pasien`
--

INSERT INTO `pasien` (`id`, `nama`, `nim`, `alamat`, `fakultas`, `jurusan`, `telp`, `email`, `riwayat`, `status_aktif`, `created_at`, `updated_at`) VALUES
(3, 'Salman', '21120122140146', 'Jepara', 'FT', 'Teknik Komputer', '0823136417', 'aryasandytia@gmail.com', '-', '-', '2026-04-11 13:16:23', '2026-04-11 13:16:23');

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `photo` varchar(255) DEFAULT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','akademik','user') NOT NULL DEFAULT 'user',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `phone`, `photo`, `username`, `password`, `role`, `created_at`) VALUES
(3, 'Salman Arya Sandytia', 'aryasandytia26@gmail.com', '081228210230', 'photo-3-1776049565591.jpeg', 'Salmanars', '$2a$10$8LvA3mgnkwGubRkki9y4luyqnMwlQAaUkLKjDxUilkSNdfZqlqdnK', 'admin', '2026-03-07 19:22:01'),
(6, 'Salman Arya Sandytia', NULL, NULL, NULL, 'akademik', '$2a$10$e9.zRXblLnpYHM67lmuQ9OnxCt5ksDCJk9D4iLktVRdhJUiO/hroO', 'akademik', '2026-03-08 08:40:01');

--
-- Indexes for dumped tables
--

--
-- Indeks untuk tabel `jadwal`
--
ALTER TABLE `jadwal`
  ADD PRIMARY KEY (`id`),
  ADD KEY `pasien_id` (`pasien_id`);

--
-- Indeks untuk tabel `pasien`
--
ALTER TABLE `pasien`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `nim` (`nim`);

--
-- Indeks untuk tabel `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT untuk tabel yang dibuang
--

--
-- AUTO_INCREMENT untuk tabel `jadwal`
--
ALTER TABLE `jadwal`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT untuk tabel `pasien`
--
ALTER TABLE `pasien`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- AUTO_INCREMENT untuk tabel `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `jadwal`
--
ALTER TABLE `jadwal`
  ADD CONSTRAINT `fk_jadwal_pasien` FOREIGN KEY (`pasien_id`) REFERENCES `pasien` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
