-- MySQL dump 10.13  Distrib 9.6.0, for macos15.7 (arm64)
--
-- Host: localhost    Database: lms
-- ------------------------------------------------------
-- Server version	9.6.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
SET @MYSQLDUMP_TEMP_LOG_BIN = @@SESSION.SQL_LOG_BIN;
SET @@SESSION.SQL_LOG_BIN= 0;

--
-- GTID state at the beginning of the backup 
--


--
-- Table structure for table `_UserPrograms`
--

DROP TABLE IF EXISTS `_UserPrograms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `_UserPrograms` (
  `A` int NOT NULL,
  `B` int NOT NULL,
  UNIQUE KEY `_UserPrograms_AB_unique` (`A`,`B`),
  KEY `_UserPrograms_B_index` (`B`),
  CONSTRAINT `_UserPrograms_A_fkey` FOREIGN KEY (`A`) REFERENCES `StudyProgram` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `_UserPrograms_B_fkey` FOREIGN KEY (`B`) REFERENCES `User` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_UserPrograms`
--

LOCK TABLES `_UserPrograms` WRITE;
/*!40000 ALTER TABLE `_UserPrograms` DISABLE KEYS */;
INSERT INTO `_UserPrograms` VALUES (1,3),(2,3),(3,3),(4,3),(5,3),(6,3),(8,3),(9,3),(10,3),(11,3),(12,3),(13,3),(14,3),(15,3),(1,4),(2,4),(3,4),(4,4),(5,4),(6,4),(7,4),(8,4),(9,4),(1,5),(2,5),(3,5),(4,5),(5,5),(6,5),(7,5),(8,5),(9,5),(10,5),(11,5),(12,5),(13,5),(14,5),(15,5),(1,6),(2,6),(3,6),(4,6),(5,6),(6,6),(7,6),(8,6),(9,6),(10,6);
/*!40000 ALTER TABLE `_UserPrograms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ActivityLog`
--

DROP TABLE IF EXISTS `ActivityLog`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ActivityLog` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int DEFAULT NULL,
  `userName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `action` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entityId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `details` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ipAddress` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=103 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ActivityLog`
--

LOCK TABLES `ActivityLog` WRITE;
/*!40000 ALTER TABLE `ActivityLog` DISABLE KEYS */;
INSERT INTO `ActivityLog` VALUES (1,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-01 10:51:03.493'),(2,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-01 11:55:21.722'),(3,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-01 15:14:20.145'),(4,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-01 15:14:20.144'),(5,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-01 15:14:20.142'),(6,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-01 15:14:20.201'),(7,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-01 15:14:20.202'),(8,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-02 08:42:40.076'),(9,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-03 03:33:03.165'),(10,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-03 06:35:27.232'),(11,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-03 07:29:39.242'),(12,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-03 09:47:56.797'),(13,1,'Administrator','CREATE','level','1','Created level TIC Bachelor ','127.0.0.1','2026-06-03 10:04:03.310'),(14,1,'Administrator','CREATE','level','2','Created level TIC Masters ','127.0.0.1','2026-06-03 10:04:20.952'),(15,1,'Administrator','CREATE','level','3','Created level Plustwo','127.0.0.1','2026-06-03 10:04:34.792'),(16,1,'Administrator','CREATE','level','4','Created level TCMIT Bachelors','127.0.0.1','2026-06-03 10:04:44.303'),(17,1,'Administrator','CREATE','level','5','Created level TCMIT Masters ','127.0.0.1','2026-06-03 10:04:49.087'),(18,1,'Administrator','CREATE','intake','2','Created intake','127.0.0.1','2026-06-03 10:05:26.456'),(19,1,'Administrator','CREATE','zone','2','Created zone','127.0.0.1','2026-06-03 10:05:58.164'),(20,1,'Administrator','CREATE','zone','3','Created zone','127.0.0.1','2026-06-03 10:06:04.538'),(21,1,'Administrator','CREATE','zone','4','Created zone','127.0.0.1','2026-06-03 10:06:09.415'),(22,1,'Administrator','CREATE','studyProgram','2','Created studyProgram','127.0.0.1','2026-06-03 10:06:44.221'),(23,1,'Administrator','UPDATE','studyProgram','1','Updated studyProgram BIT','127.0.0.1','2026-06-03 10:07:11.579'),(24,1,'Administrator','CREATE','studyProgram','3','Created studyProgram','127.0.0.1','2026-06-03 10:07:33.611'),(25,1,'Administrator','CREATE','studyProgram','4','Created studyProgram','127.0.0.1','2026-06-03 10:07:55.227'),(26,1,'Administrator','CREATE','studyProgram','5','Created studyProgram','127.0.0.1','2026-06-03 10:08:13.649'),(27,1,'Administrator','CREATE','studyProgram','6','Created studyProgram','127.0.0.1','2026-06-03 10:08:35.182'),(28,1,'Administrator','CREATE','studyProgram','7','Created studyProgram','127.0.0.1','2026-06-03 10:09:41.816'),(29,1,'Administrator','CREATE','studyProgram','8','Created studyProgram','127.0.0.1','2026-06-03 10:10:02.117'),(30,1,'Administrator','CREATE','studyProgram','9','Created studyProgram','127.0.0.1','2026-06-03 10:10:23.762'),(31,1,'Administrator','CREATE','studyProgram','10','Created studyProgram','127.0.0.1','2026-06-03 10:11:06.445'),(32,1,'Administrator','CREATE','studyProgram','11','Created studyProgram','127.0.0.1','2026-06-03 10:11:34.555'),(33,1,'Administrator','CREATE','studyProgram','12','Created studyProgram','127.0.0.1','2026-06-03 10:12:07.847'),(34,1,'Administrator','CREATE','studyProgram','13','Created studyProgram','127.0.0.1','2026-06-03 10:12:34.071'),(35,1,'Administrator','CREATE','studyProgram','14','Created studyProgram','127.0.0.1','2026-06-03 10:12:53.890'),(36,1,'Administrator','CREATE','studyProgram','15','Created studyProgram','127.0.0.1','2026-06-03 10:13:10.225'),(37,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 06:33:19.886'),(38,1,'Administrator','UPDATE','studyProgram','12','Updated studyProgram +2 Science ','127.0.0.1','2026-06-04 06:39:33.392'),(39,1,'Administrator','UPDATE','studyProgram','13','Updated studyProgram +2 Management ','127.0.0.1','2026-06-04 06:39:45.283'),(40,1,'Administrator','UPDATE','studyProgram','14','Updated studyProgram +2 Humanities ','127.0.0.1','2026-06-04 06:39:57.470'),(41,1,'Administrator','UPDATE','studyProgram','15','Updated studyProgram +2 Law ','127.0.0.1','2026-06-04 06:40:07.532'),(42,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 07:14:46.679'),(43,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 07:16:10.180'),(44,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 07:21:07.739'),(45,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 07:21:42.469'),(46,4,'Pragati','LOGIN','User','4','User logged in','127.0.0.1','2026-06-04 07:38:10.641'),(47,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 07:40:26.886'),(48,1,'Administrator','UPDATE','User','1','User changed their password','127.0.0.1','2026-06-04 07:40:45.974'),(49,4,'Pragati','LOGIN','User','4','User logged in','127.0.0.1','2026-06-04 07:42:07.036'),(50,4,'Pragati','LOGIN','User','4','User logged in','127.0.0.1','2026-06-04 07:43:22.305'),(51,4,'Pragati','LOGIN','User','4','User logged in','127.0.0.1','2026-06-04 07:45:03.073'),(52,5,'pelav','LOGIN','User','5','User logged in','127.0.0.1','2026-06-04 07:47:27.353'),(53,2,'Sajha ','LOGIN','User','2','User logged in','127.0.0.1','2026-06-04 07:51:51.174'),(54,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 07:52:47.551'),(55,2,'Sajha ','LOGIN','User','2','User logged in','127.0.0.1','2026-06-04 07:53:52.226'),(56,2,'Sajha ','LOGIN','User','2','User logged in','127.0.0.1','2026-06-04 08:10:17.754'),(57,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 09:05:18.601'),(58,5,'pelav','LOGIN','User','5','User logged in','127.0.0.1','2026-06-04 09:47:07.426'),(59,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 09:47:38.648'),(60,5,'pelav','LOGIN','User','5','User logged in','127.0.0.1','2026-06-04 09:48:42.650'),(61,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 09:49:25.600'),(62,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 09:55:08.133'),(63,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 09:57:34.224'),(64,1,'Administrator','BULK_SOFT_DELETE','Student',NULL,'Bulk soft-deleted 434 students','127.0.0.1','2026-06-04 10:08:19.274'),(65,1,'Administrator','BULK_SOFT_DELETE','Student',NULL,'Bulk soft-deleted 434 students','127.0.0.1','2026-06-04 10:08:34.509'),(66,1,'Administrator','HARD_DELETE','Student','39','Permanently deleted student: Diya dahal','127.0.0.1','2026-06-04 10:08:45.614'),(67,1,'Administrator','HARD_DELETE','Student','448','Permanently deleted student: Prabi','127.0.0.1','2026-06-04 10:08:58.743'),(68,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-04 10:10:18.115'),(69,1,'Administrator','HARD_DELETE','Student','441','Permanently deleted student: Asim Tamang','127.0.0.1','2026-06-05 00:35:33.191'),(70,1,'Administrator','HARD_DELETE','Student','439','Permanently deleted student: Sarita kumari yadav ','127.0.0.1','2026-06-05 00:35:35.421'),(71,1,'Administrator','HARD_DELETE','Student','438','Permanently deleted student: BIRENDRA LUHAR','127.0.0.1','2026-06-05 00:35:37.528'),(72,1,'Administrator','HARD_DELETE','Student','437','Permanently deleted student: Keshab Air','127.0.0.1','2026-06-05 00:35:39.526'),(73,1,'Administrator','HARD_DELETE','Student','436','Permanently deleted student: Bikesh Kumar Yadav ','127.0.0.1','2026-06-05 00:35:41.578'),(74,1,'Administrator','HARD_DELETE','Student','435','Permanently deleted student: Yugesh Pokhrel','127.0.0.1','2026-06-05 00:35:43.762'),(75,1,'Administrator','HARD_DELETE','Student','434','Permanently deleted student: Rabin Acharya','127.0.0.1','2026-06-05 00:35:45.535'),(76,1,'Administrator','HARD_DELETE','Student','447','Permanently deleted student: Rita','127.0.0.1','2026-06-05 00:35:56.214'),(77,1,'Administrator','HARD_DELETE','Student','446','Permanently deleted student: prabin','127.0.0.1','2026-06-05 00:35:58.748'),(78,1,'Administrator','HARD_DELETE','Student','445','Permanently deleted student: shyam','127.0.0.1','2026-06-05 00:36:01.481'),(79,1,'Administrator','HARD_DELETE','Student','444','Permanently deleted student: hello check','127.0.0.1','2026-06-05 00:36:03.732'),(80,1,'Administrator','HARD_DELETE','Student','443','Permanently deleted student: Chandra rai','127.0.0.1','2026-06-05 00:36:07.369'),(81,1,'Administrator','HARD_DELETE','Student','442','Permanently deleted student: Amit Chaudhary','127.0.0.1','2026-06-05 00:36:11.274'),(82,1,'Administrator','HARD_DELETE','Student','433','Permanently deleted student: Bibek Duwadi','127.0.0.1','2026-06-05 00:36:13.807'),(83,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-05 01:10:51.861'),(84,1,'Administrator','BULK_HARD_DELETE','Student',NULL,'Permanently deleted 418 students','127.0.0.1','2026-06-05 01:11:21.748'),(85,1,'Administrator','BULK_SOFT_DELETE','Student',NULL,'Bulk soft-deleted 434 students','127.0.0.1','2026-06-05 01:12:50.213'),(86,1,'Administrator','BULK_HARD_DELETE','Student',NULL,'Permanently deleted 434 students','127.0.0.1','2026-06-05 01:13:03.349'),(87,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-08 05:14:25.368'),(88,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-08 05:16:04.219'),(89,1,'Administrator','BULK_UPDATE','Student',NULL,'Bulk updated 125 students: {\"councelorName\":\"Pragati\"}','127.0.0.1','2026-06-08 05:17:17.072'),(90,6,'sagar','LOGIN','User','6','User logged in','127.0.0.1','2026-06-08 05:23:48.101'),(91,4,'Pragati','LOGIN','User','4','User logged in','127.0.0.1','2026-06-08 05:25:28.801'),(92,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-08 05:30:29.211'),(93,4,'Pragati','LOGIN','User','4','User logged in','127.0.0.1','2026-06-08 05:32:19.491'),(94,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-09 03:53:47.426'),(95,5,'pelav','LOGIN','User','5','User logged in','127.0.0.1','2026-06-09 03:53:58.271'),(96,5,'pelav','CREATE','Call Log','1','Logged a call: Called','127.0.0.1','2026-06-09 04:10:48.514'),(97,5,'pelav','UPDATE','Student','1','Updated planned visit date to null','127.0.0.1','2026-06-09 04:11:54.651'),(98,5,'pelav','UPDATE','Student','1','Updated planned visit date to null','127.0.0.1','2026-06-09 04:11:55.703'),(99,5,'pelav','UPDATE','Student','1','Updated planned visit date to 2026-06-16','127.0.0.1','2026-06-09 04:12:02.887'),(100,5,'pelav','UPDATE','Student','3','Updated planned visit date to 2026-06-16','127.0.0.1','2026-06-09 04:15:02.767'),(101,1,'Administrator','LOGIN','User','1','User logged in','127.0.0.1','2026-06-09 04:27:34.079'),(102,4,'Pragati','LOGIN','User','4','User logged in','127.0.0.1','2026-06-09 04:43:34.226');
/*!40000 ALTER TABLE `ActivityLog` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `CallCenterCall`
--

DROP TABLE IF EXISTS `CallCenterCall`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `CallCenterCall` (
  `id` int NOT NULL AUTO_INCREMENT,
  `studentNumber` int NOT NULL,
  `callCenterName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `agentName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `callDate` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `callStatus` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `callRemarks` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `callTranscript` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sentimentLabel` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sentimentScore` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `CallCenterCall_studentNumber_idx` (`studentNumber`),
  KEY `CallCenterCall_callDate_idx` (`callDate`),
  CONSTRAINT `CallCenterCall_studentNumber_fkey` FOREIGN KEY (`studentNumber`) REFERENCES `Student` (`studentNumber`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `CallCenterCall`
--

LOCK TABLES `CallCenterCall` WRITE;
/*!40000 ALTER TABLE `CallCenterCall` DISABLE KEYS */;
INSERT INTO `CallCenterCall` VALUES (1,1,'pelav','pelav','2026-06-09 04:10:48.454','Called','call received will come \n',NULL,NULL,NULL);
/*!40000 ALTER TABLE `CallCenterCall` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Intake`
--

DROP TABLE IF EXISTS `Intake`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Intake` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `startDate` datetime(3) NOT NULL,
  `endDate` datetime(3) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Intake`
--

LOCK TABLES `Intake` WRITE;
/*!40000 ALTER TABLE `Intake` DISABLE KEYS */;
INSERT INTO `Intake` VALUES (1,'Fall 2026','2026-06-01 10:41:45.051','2026-06-01 10:41:45.051'),(2,'2083','2026-06-03 00:00:00.000','2027-04-03 00:00:00.000');
/*!40000 ALTER TABLE `Intake` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Level`
--

DROP TABLE IF EXISTS `Level`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Level` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Level_name_key` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Level`
--

LOCK TABLES `Level` WRITE;
/*!40000 ALTER TABLE `Level` DISABLE KEYS */;
INSERT INTO `Level` VALUES (3,'Plustwo'),(4,'TCMIT Bachelors'),(5,'TCMIT Masters '),(1,'TIC Bachelor '),(2,'TIC Masters ');
/*!40000 ALTER TABLE `Level` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ProgramTarget`
--

DROP TABLE IF EXISTS `ProgramTarget`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ProgramTarget` (
  `id` int NOT NULL AUTO_INCREMENT,
  `studyProgramId` int NOT NULL,
  `targetCount` int NOT NULL,
  `year` int NOT NULL,
  `weekNumber` int NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ProgramTarget_studyProgramId_year_weekNumber_key` (`studyProgramId`,`year`,`weekNumber`),
  CONSTRAINT `ProgramTarget_studyProgramId_fkey` FOREIGN KEY (`studyProgramId`) REFERENCES `StudyProgram` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ProgramTarget`
--

LOCK TABLES `ProgramTarget` WRITE;
/*!40000 ALTER TABLE `ProgramTarget` DISABLE KEYS */;
/*!40000 ALTER TABLE `ProgramTarget` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Role`
--

DROP TABLE IF EXISTS `Role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Role` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `permissions` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Role_name_key` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Role`
--

LOCK TABLES `Role` WRITE;
/*!40000 ALTER TABLE `Role` DISABLE KEYS */;
INSERT INTO `Role` VALUES (26,'Admin','all control','[\"view_dashboard\",\"create_students\",\"edit_students\",\"delete_students\",\"export_data\",\"manage_users\",\"manage_roles\",\"manage_master_data\",\"view_reports\",\"bulk_action\",\"log_calls\",\"menu_dashboard\",\"menu_students\",\"menu_my_students\",\"menu_pipeline\",\"menu_leaderboard\",\"menu_programs\",\"menu_intakes\",\"menu_zones\",\"menu_users\",\"menu_roles\",\"menu_report\",\"menu_activity_log\",\"menu_dialer_settings\",\"menu_whatsapp_settings\",\"menu_email_settings\",\"widget_stats\",\"widget_priority_desk\",\"widget_pipeline\",\"widget_campus_coverage\",\"widget_interest_analysis\",\"widget_program_hotspots\",\"widget_visit_velocity\",\"widget_lead_sources\",\"widget_interaction_sentiment\",\"widget_academic_levels\",\"widget_level_breakdown\",\"widget_my_students\",\"widget_search\",\"widget_add_student\",\"widget_quick_actions\",\"widget_leaderboard\",\"widget_program_summary\",\"widget_program_summary_table\",\"widget_counselor_program_summary\",\"widget_callcenter_summary\",\"widget_agent_summary\",\"widget_counselor_summary\",\"widget_system_status\",\"widget_callcenter_individual\",\"widget_department_performance\",\"widget_admission_performance\",\"widget_my_performance\",\"widget_weekly_goals\",\"widget_achievement_journey\",\"widget_recent_activity\"]'),(27,'Agent','','[\"view_dashboard\",\"menu_my_students\",\"widget_my_students\",\"widget_lead_sources\",\"widget_achievement_journey\",\"menu_dashboard\"]'),(28,'Counsellor ','Counsellor ','[\"view_dashboard\",\"create_students\",\"edit_students\",\"menu_dashboard\",\"menu_students\",\"menu_my_students\",\"menu_pipeline\",\"menu_leaderboard\",\"widget_stats\",\"widget_priority_desk\",\"widget_campus_coverage\",\"widget_pipeline\",\"widget_interest_analysis\",\"widget_program_hotspots\",\"widget_visit_velocity\",\"widget_lead_sources\",\"widget_interaction_sentiment\",\"widget_my_students\",\"widget_level_breakdown\",\"widget_search\",\"widget_counselor_program_summary\",\"widget_callcenter_summary\",\"widget_agent_summary\",\"widget_admission_performance\",\"widget_achievement_journey\",\"widget_weekly_goals\",\"widget_my_performance\",\"widget_add_student\"]'),(29,'Call Center ','call center role for callers ','[\"view_dashboard\",\"menu_dashboard\",\"menu_my_students\",\"widget_callcenter_individual\",\"widget_my_performance\",\"menu_leaderboard\"]'),(30,'Principal','','[\"view_dashboard\",\"create_students\",\"edit_students\",\"delete_students\",\"export_data\",\"menu_dashboard\",\"menu_students\",\"menu_my_students\",\"menu_pipeline\",\"menu_leaderboard\",\"menu_programs\",\"widget_stats\",\"widget_campus_coverage\",\"widget_pipeline\",\"widget_interest_analysis\",\"widget_program_hotspots\",\"widget_my_students\",\"widget_academic_levels\",\"widget_level_breakdown\",\"widget_interaction_sentiment\",\"widget_add_student\",\"widget_search\",\"widget_quick_actions\",\"widget_leaderboard\",\"widget_counselor_program_summary\",\"widget_callcenter_summary\",\"widget_counselor_summary\",\"widget_agent_summary\",\"widget_system_status\",\"widget_department_performance\",\"widget_admission_performance\",\"widget_weekly_goals\",\"widget_my_performance\",\"widget_achievement_journey\"]'),(31,'HOD','HOD','[\"view_dashboard\",\"create_students\",\"edit_students\",\"delete_students\",\"log_calls\",\"menu_dashboard\",\"menu_my_students\",\"menu_pipeline\",\"menu_leaderboard\",\"widget_stats\",\"widget_pipeline\",\"widget_campus_coverage\",\"widget_interest_analysis\",\"widget_program_hotspots\",\"widget_interaction_sentiment\",\"widget_my_students\",\"widget_search\",\"widget_add_student\",\"widget_quick_actions\",\"widget_program_summary\",\"widget_program_summary_table\",\"widget_department_performance\",\"widget_admission_performance\",\"widget_my_performance\",\"widget_weekly_goals\",\"widget_achievement_journey\",\"widget_recent_activity\"]');
/*!40000 ALTER TABLE `Role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Student`
--

DROP TABLE IF EXISTS `Student`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Student` (
  `studentNumber` int NOT NULL AUTO_INCREMENT,
  `fullName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phoneNumber` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entryDate` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `councelorName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `feeDealt` double DEFAULT NULL,
  `remarks` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `source` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `agentSourceDetails` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `assignedCallCenter` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `parentsName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `parentsNumber` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `previousSchool` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `callCenterCallDetails` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isAdmitted` tinyint(1) NOT NULL DEFAULT '0',
  `numberOfCollegeVisits` int NOT NULL DEFAULT '0',
  `plannedVisitDate` datetime(3) DEFAULT NULL,
  `nextFollowUpDate` datetime(3) DEFAULT NULL,
  `studyProgramId` int NOT NULL,
  `zoneId` int NOT NULL,
  `intakeId` int NOT NULL,
  `leadScore` int DEFAULT '50',
  `leadTier` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT 'Warm',
  `pipelineStage` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT 'New',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `isDeleted` tinyint(1) NOT NULL DEFAULT '0',
  `updatedAt` datetime(3) DEFAULT NULL,
  `admissionDate` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`studentNumber`),
  UNIQUE KEY `Student_email_key` (`email`),
  UNIQUE KEY `Student_phoneNumber_key` (`phoneNumber`),
  KEY `Student_isDeleted_idx` (`isDeleted`),
  KEY `Student_councelorName_idx` (`councelorName`),
  KEY `Student_agentSourceDetails_idx` (`agentSourceDetails`),
  KEY `Student_assignedCallCenter_idx` (`assignedCallCenter`),
  KEY `Student_entryDate_idx` (`entryDate`),
  KEY `Student_nextFollowUpDate_idx` (`nextFollowUpDate`),
  KEY `Student_plannedVisitDate_idx` (`plannedVisitDate`),
  KEY `Student_isAdmitted_idx` (`isAdmitted`),
  KEY `Student_source_idx` (`source`),
  KEY `Student_intakeId_fkey` (`intakeId`),
  KEY `Student_studyProgramId_fkey` (`studyProgramId`),
  KEY `Student_zoneId_fkey` (`zoneId`),
  CONSTRAINT `Student_intakeId_fkey` FOREIGN KEY (`intakeId`) REFERENCES `Intake` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Student_studyProgramId_fkey` FOREIGN KEY (`studyProgramId`) REFERENCES `StudyProgram` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `Student_zoneId_fkey` FOREIGN KEY (`zoneId`) REFERENCES `Zone` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1469 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Student`
--

LOCK TABLES `Student` WRITE;
/*!40000 ALTER TABLE `Student` DISABLE KEYS */;
INSERT INTO `Student` VALUES (1,'John Doe','john.doe@example.com','9841234567','2026-06-01 10:41:45.055','Pragati',NULL,'','','','pelav','','','','','','[Jun 9, 2026, 9:55 AM] call received will come \n',0,0,'2026-06-16 00:00:00.000','2026-06-12 00:00:00.000',1,1,1,50,'Warm','New','2026-06-01 10:41:45.055',0,'2026-06-09 04:19:31.498',NULL),(2,'ram','P@ggg','568','2026-06-01 11:54:53.719','Pragati',NULL,'dfd','Website',NULL,NULL,'dd','d','dfdf','dff','Website',NULL,0,1,NULL,NULL,1,1,1,50,'Warm','New','2026-06-01 11:54:53.720',0,'2026-06-08 05:17:17.063',NULL),(3,'pk','KK@gmail.com','000','2026-06-03 06:35:12.829','Pragati',NULL,'kkjk','College Visit','','pelav','kjkjk','KJKJ','KJKJ','kjkjk','TCMIT',NULL,0,1,'2026-06-16 00:00:00.000','2026-06-12 00:00:00.000',1,1,1,50,'Warm','New','2026-06-03 06:35:12.831',0,'2026-06-09 04:19:35.681',NULL),(1342,'Kamal Bahadur Budha ','temp-9.77974E+12@lms.local','9.77974E+12','2026-06-08 05:16:31.985','Pragati',NULL,'See results ',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:31.985',0,'2026-06-08 05:17:17.063',NULL),(1343,'Preeti verma','temp-9815565444@lms.local','9815565444','2026-06-08 05:16:32.006','Pragati',NULL,'3.56',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.006',0,'2026-06-08 05:17:17.063',NULL),(1344,'Sanjip mehta ','temp-9704676810@lms.local','9704676810','2026-06-08 05:16:32.009','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.009',0,'2026-06-08 05:17:17.063',NULL),(1345,'Karan Kumar18','temp-Bhimapaswan@lms.local','Bhimapaswan','2026-06-08 05:16:32.012','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.012',0,'2026-06-08 05:17:17.063',NULL),(1346,'Man bhadur bist','temp-97674534@lms.local','97674534','2026-06-08 05:16:32.014','Pragati',NULL,'See result check ',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.014',0,'2026-06-08 05:17:17.063',NULL),(1347,'Sanisa Rai ','temp-9765752802@lms.local','9765752802','2026-06-08 05:16:32.016','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.016',0,'2026-06-08 05:17:17.063',NULL),(1348,'Sugandha chaudhary','temp-9808108512@lms.local','9808108512','2026-06-08 05:16:32.019','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.019',0,'2026-06-08 05:17:17.063',NULL),(1349,'Saroj Bam','temp-9.77976E+12@lms.local','9.77976E+12','2026-06-08 05:16:32.021','Pragati',NULL,'07503252',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.021',0,'2026-06-08 05:17:17.063',NULL),(1350,'Sundarshresth ','temp-9761885377@lms.local','9761885377','2026-06-08 05:16:32.023','Pragati',NULL,'03000739\'A\'',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.023',0,'2026-06-08 05:17:17.063',NULL),(1351,'Arman tamang','temp-9709450550@lms.local','9709450550','2026-06-08 05:16:32.025','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.025',0,'2026-06-08 05:17:17.063',NULL),(1352,'Sujan Khatri ','temp-9767830350@lms.local','9767830350','2026-06-08 05:16:32.027','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.027',0,'2026-06-08 05:17:17.063',NULL),(1353,'Purna Bahadur b.k','temp-9749753518@lms.local','9749753518','2026-06-08 05:16:32.029','Pragati',NULL,'Purna \n[New Visit]: Purna Bahadur b.k\n',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.029',0,'2026-06-08 05:17:17.063',NULL),(1354,'Ayusha Shrestha ','temp-9762871818@lms.local','9762871818','2026-06-08 05:16:32.031','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'TCMIT',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.031',0,'2026-06-08 05:17:17.063',NULL),(1355,'Madho Patel','temp-9709227062@lms.local','9709227062','2026-06-08 05:16:32.034','Pragati',NULL,'Result',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.034',0,'2026-06-08 05:17:17.063',NULL),(1356,'Kanchhi sherpa','temp-9863962086@lms.local','9863962086','2026-06-08 05:16:32.036','Pragati',NULL,'2.93',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.036',0,'2026-06-08 05:17:17.063',NULL),(1357,'Milan blon','temp-9762176619@lms.local','9762176619','2026-06-08 05:16:32.038','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.038',0,'2026-06-08 05:17:17.063',NULL),(1358,'Nomin darlami','temp-9867147303@lms.local','9867147303','2026-06-08 05:16:32.040','Pragati',NULL,'-','','','','','','Website','','',NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.040',0,'2026-06-08 05:28:33.543',NULL),(1359,'Rabin Sunar','temp-9766617454@lms.local','9766617454','2026-06-08 05:16:32.041','Pragati',NULL,'05300090P',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.041',0,'2026-06-08 05:17:17.063',NULL),(1360,'Bibas thatal','temp-9704143408@lms.local','9704143408','2026-06-08 05:16:32.043','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.043',0,'2026-06-08 05:17:17.063',NULL),(1361,'Abhi khadka','temp-9768839361@lms.local','9768839361','2026-06-08 05:16:32.045','Pragati',NULL,'Pass',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.045',0,'2026-06-08 05:17:17.063',NULL),(1362,'Parjwal rai','temp-9844604005@lms.local','9844604005','2026-06-08 05:16:32.048','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.048',0,'2026-06-08 05:17:17.063',NULL),(1363,'Arun khatri','temp-9763837476@lms.local','9763837476','2026-06-08 05:16:32.049','Pragati',NULL,'Marks ',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.049',0,'2026-06-08 05:17:17.063',NULL),(1364,'Bhadra bohara ','temp-9743595940@lms.local','9743595940','2026-06-08 05:16:32.051','Pragati',NULL,'87100100v\n[New Visit]: 2.81 GPA',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.051',0,'2026-06-08 05:17:17.063',NULL),(1365,'Shrajesh Bikram Thapa','temp-9814121214@lms.local','9814121214','2026-06-08 05:16:32.054','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.054',0,'2026-06-08 05:17:17.063',NULL),(1366,'Prashamsa Mijar','temp-19767660788@lms.local','19767660788','2026-06-08 05:16:32.056','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.056',0,'2026-06-08 05:17:17.063',NULL),(1367,'Ritu Budha','temp-9768883951@lms.local','9768883951','2026-06-08 05:16:32.058','Pragati',NULL,'Magar',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.058',0,'2026-06-08 05:17:17.063',NULL),(1368,'Mohan Timilsina','temp-9766000806@lms.local','9766000806','2026-06-08 05:16:32.060','Pragati',NULL,'Kanun law',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.060',0,'2026-06-08 05:17:17.063',NULL),(1369,'Renuka kunwar ','temp-9847445278@lms.local','9847445278','2026-06-08 05:16:32.062','Pragati',NULL,'Ou',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.062',0,'2026-06-08 05:17:17.063',NULL),(1370,'Anup khadka','temp-9847025252@lms.local','9847025252','2026-06-08 05:16:32.064','Pragati',NULL,'Anup',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.064',0,'2026-06-08 05:17:17.063',NULL),(1371,'Gopi Batala','temp-19767903200@lms.local','19767903200','2026-06-08 05:16:32.066','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.066',0,'2026-06-08 05:17:17.063',NULL),(1372,'Karan kumar kandu','temp-9713845004@lms.local','9713845004','2026-06-08 05:16:32.068','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.068',0,'2026-06-08 05:17:17.063',NULL),(1373,'PRAGATI ','temp-9762468051@lms.local','9762468051','2026-06-08 05:16:32.069','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.069',0,'2026-06-08 05:17:17.063',NULL),(1374,'Tulimaya Magar','temp-9865107468@lms.local','9865107468','2026-06-08 05:16:32.071','Pragati',NULL,'Goltar ',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.071',0,'2026-06-08 05:17:17.063',NULL),(1375,'Bijaya Tamang ','temp-9803374043@lms.local','9803374043','2026-06-08 05:16:32.073','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.073',0,'2026-06-08 05:17:17.063',NULL),(1376,'Sarita Ghorasaini','temp-9865148006@lms.local','9865148006','2026-06-08 05:16:32.075','Pragati',NULL,'See result ',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.075',0,'2026-06-08 05:17:17.063',NULL),(1377,'Mukesh Basnet','temp-9809666930@lms.local','9809666930','2026-06-08 05:16:32.076','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.076',0,'2026-06-08 05:17:17.063',NULL),(1378,'Tej ','temp-9763296141@lms.local','9763296141','2026-06-08 05:16:32.078','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.078',0,'2026-06-08 05:17:17.063',NULL),(1379,'Brijesh Kumar Mahato ','temp-9709345707@lms.local','9709345707','2026-06-08 05:16:32.080','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.080',0,'2026-06-08 05:17:17.063',NULL),(1380,'Rita','temp-9822@lms.local','9822','2026-06-08 05:16:32.082','Pragati',NULL,'kmlklklkl',NULL,NULL,NULL,NULL,NULL,'TCMIT',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.082',0,'2026-06-08 05:17:17.063',NULL),(1381,'Prashamsha Mishra','temp-9823540741@lms.local','9823540741','2026-06-08 05:16:32.083','Pragati',NULL,'I would like to know more about bhm course ',NULL,NULL,NULL,NULL,NULL,'TCMIT',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.083',0,'2026-06-08 05:17:17.063',NULL),(1382,'kp','temp-999@lms.local','999','2026-06-08 05:16:32.085','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'SOBM',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.085',0,'2026-06-08 05:17:17.063',NULL),(1383,'test1','temp-985@lms.local','985','2026-06-08 05:16:32.087','Pragati',NULL,'aucha ki ',NULL,NULL,NULL,NULL,NULL,'TCMIT',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.087',0,'2026-06-08 05:17:17.063',NULL),(1384,'Rahul tamang','temp-9766430526@lms.local','9766430526','2026-06-08 05:16:32.089','Pragati',NULL,'See\n',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.089',0,'2026-06-08 05:17:17.063',NULL),(1385,'RUPA SAH','temp-9709056837@lms.local','9709056837','2026-06-08 05:16:32.090','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.090',0,'2026-06-08 05:17:17.063',NULL),(1386,'Soniya gurung ','temp-9743892829@lms.local','9743892829','2026-06-08 05:16:32.092','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.092',0,'2026-06-08 05:17:17.063',NULL),(1387,'Rajina shrees ','temp-9845455699@lms.local','9845455699','2026-06-08 05:16:32.094','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.094',0,'2026-06-08 05:17:17.063',NULL),(1388,'Beli Maya Ale','temp-9816601557@lms.local','9816601557','2026-06-08 05:16:32.097','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.097',0,'2026-06-08 05:17:17.063',NULL),(1389,'Rohit Rai','temp-9.77984E+12@lms.local','9.77984E+12','2026-06-08 05:16:32.100','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.100',0,'2026-06-08 05:17:17.063',NULL),(1390,'Kamala pathak','temp-9865624032@lms.local','9865624032','2026-06-08 05:16:32.102','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.102',0,'2026-06-08 05:17:17.063',NULL),(1391,'Ngima lamu sherpa','temp-9.77986E+12@lms.local','9.77986E+12','2026-06-08 05:16:32.104','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.104',0,'2026-06-08 05:17:17.063',NULL),(1392,'ghanshyam kumal','temp-9861066516@lms.local','9861066516','2026-06-08 05:16:32.107','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.107',0,'2026-06-08 05:17:17.063',NULL),(1393,'Rabindra Yadav ','temp-9819722542@lms.local','9819722542','2026-06-08 05:16:32.109','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.109',0,'2026-06-08 05:17:17.063',NULL),(1394,'Sonu kumari ','temp-9813439638@lms.local','9813439638','2026-06-08 05:16:32.111','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.111',0,'2026-06-08 05:17:17.063',NULL),(1395,'Sita Saud ','temp-9866552446@lms.local','9866552446','2026-06-08 05:16:32.113','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.113',0,'2026-06-08 05:17:17.063',NULL),(1396,'Nisma saud ','temp-9800631629@lms.local','9800631629','2026-06-08 05:16:32.116','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.116',0,'2026-06-08 05:17:17.063',NULL),(1397,'Prabesh Xettri','temp-9.77987E+12@lms.local','9.77987E+12','2026-06-08 05:16:32.118','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.118',0,'2026-06-08 05:17:17.063',NULL),(1398,'Anupam Bhandari ','temp-9749783276@lms.local','9749783276','2026-06-08 05:16:32.120','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'TIC',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.120',0,'2026-06-08 05:17:17.063',NULL),(1399,'RAJNISH KUMAR MANDAL','temp-9812375198@lms.local','9812375198','2026-06-08 05:16:32.121','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.121',0,'2026-06-08 05:17:17.063',NULL),(1400,'Niraj Xettri','temp-9849604026@lms.local','9849604026','2026-06-08 05:16:32.123','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.123',0,'2026-06-08 05:17:17.063',NULL),(1401,'Karan limbu ','temp-9701346634@lms.local','9701346634','2026-06-08 05:16:32.126','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.126',0,'2026-06-08 05:17:17.063',NULL),(1402,'Kalpana chunara','temp-9748238878@lms.local','9748238878','2026-06-08 05:16:32.128','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.128',0,'2026-06-08 05:17:17.063',NULL),(1403,'Ankit Adai ','temp-9769450748@lms.local','9769450748','2026-06-08 05:16:32.130','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.130',0,'2026-06-08 05:17:17.063',NULL),(1404,'Shusmita thapa','temp-9823731667@lms.local','9823731667','2026-06-08 05:16:32.132','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.132',0,'2026-06-08 05:17:17.063',NULL),(1405,'Sunil sinjali','temp-9767939568@lms.local','9767939568','2026-06-08 05:16:32.134','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.134',0,'2026-06-08 05:17:17.063',NULL),(1406,'Bhim Dhami','temp-9767690038@lms.local','9767690038','2026-06-08 05:16:32.136','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.136',0,'2026-06-08 05:17:17.063',NULL),(1407,'4☺️2 rm','temp-909 6  ..9#@lms.local','909 6  ..9#','2026-06-08 05:16:32.138','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.138',0,'2026-06-08 05:17:17.063',NULL),(1408,'Sambridhi Timsina','temp-9861196083@lms.local','9861196083','2026-06-08 05:16:32.140','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'TIC',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.140',0,'2026-06-08 05:17:17.063',NULL),(1409,'SUSHILA SHARKI ','temp-9761173166@lms.local','9761173166','2026-06-08 05:16:32.143','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.143',0,'2026-06-08 05:17:17.063',NULL),(1410,'Rajan pandey','temp-9867016119@lms.local','9867016119','2026-06-08 05:16:32.145','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.145',0,'2026-06-08 05:17:17.063',NULL),(1411,'Kabita bajgai','temp-9816926745@lms.local','9816926745','2026-06-08 05:16:32.147','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.147',0,'2026-06-08 05:17:17.063',NULL),(1412,'Abishek shasangkhar ','temp-9863952934@lms.local','9863952934','2026-06-08 05:16:32.149','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.149',0,'2026-06-08 05:17:17.063',NULL),(1413,'Sangita pun','temp-9743373038@lms.local','9743373038','2026-06-08 05:16:32.151','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.151',0,'2026-06-08 05:17:17.063',NULL),(1414,'Suraj Sah','temp-9705345054@lms.local','9705345054','2026-06-08 05:16:32.153','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.153',0,'2026-06-08 05:17:17.063',NULL),(1415,'mmm','temp-88@lms.local','88','2026-06-08 05:16:32.155','Pragati',NULL,'dfdf',NULL,NULL,NULL,NULL,NULL,'TCMIT',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.155',0,'2026-06-08 05:17:17.063',NULL),(1416,'Tanisha Bhatta','temp-9745579105@lms.local','9745579105','2026-06-08 05:16:32.157','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.157',0,'2026-06-08 05:17:17.063',NULL),(1417,'DILJAL MAHARA','temp-9700313578@lms.local','9700313578','2026-06-08 05:16:32.159','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.159',0,'2026-06-08 05:17:17.063',NULL),(1418,'Sunil khadka','temp-9849698970@lms.local','9849698970','2026-06-08 05:16:32.161','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.161',0,'2026-06-08 05:17:17.063',NULL),(1419,'Nirmal Budhathoki ','temp-9840960025@lms.local','9840960025','2026-06-08 05:16:32.163','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.163',0,'2026-06-08 05:17:17.063',NULL),(1420,'Hima Bohara xettri','temp-9743420448@lms.local','9743420448','2026-06-08 05:16:32.164','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.164',0,'2026-06-08 05:17:17.063',NULL),(1421,'Bishal budhathoki','temp-9852364123@lms.local','9852364123','2026-06-08 05:16:32.167','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.167',0,'2026-06-08 05:17:17.063',NULL),(1422,'Samir Pun ','temp-9863025410@lms.local','9863025410','2026-06-08 05:16:32.169','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.169',0,'2026-06-08 05:17:17.063',NULL),(1423,'jj','temp-44@lms.local','44','2026-06-08 05:16:32.171','Pragati',NULL,'dfadf da ',NULL,NULL,NULL,NULL,NULL,'TCMIT',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.171',0,'2026-06-08 05:17:17.063',NULL),(1424,'Biswash Chapagain','temp-9814948443@lms.local','9814948443','2026-06-08 05:16:32.173','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'-',NULL,NULL,NULL,0,1,'2026-06-10 00:00:00.000','2026-06-12 00:00:00.000',1,3,1,50,'Warm','New','2026-06-08 05:16:32.173',0,'2026-06-09 04:32:01.212',NULL),(1425,'Rahul ','temp-9709833157@lms.local','9709833157','2026-06-08 05:16:32.176','Pragati',NULL,'Rusules',NULL,NULL,NULL,NULL,NULL,'-',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.176',0,'2026-06-08 05:17:17.063',NULL),(1426,'Kamala paudel ','temp-9769719004@lms.local','9769719004','2026-06-08 05:16:32.178','Pragati',NULL,'\n[New Visit]: 22s2 3 wnwe2',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.178',0,'2026-06-08 05:17:17.063',NULL),(1427,'Pabitra kc','temp-9748719968@lms.local','9748719968','2026-06-08 05:16:32.180','Pragati',NULL,'\n[New Visit]: See result',NULL,NULL,NULL,NULL,NULL,'-',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.180',0,'2026-06-08 05:17:17.063',NULL),(1428,'Test Student','temp-9812345678@lms.local','9812345678','2026-06-08 05:16:32.182','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'-',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.182',0,'2026-06-08 05:17:17.063',NULL),(1429,'Nishan LAMJEL','temp-9745957377@lms.local','9745957377','2026-06-08 05:16:32.185','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.185',0,'2026-06-08 05:17:17.063',NULL),(1430,'Rikesh Nepali','temp-9714304709@lms.local','9714304709','2026-06-08 05:16:32.186','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.186',0,'2026-06-08 05:17:17.063',NULL),(1431,'Manju adhikari','temp-9768344239@lms.local','9768344239','2026-06-08 05:16:32.189','Pragati',NULL,'Result update',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,3,'2026-06-09 00:00:00.000','2026-06-10 00:00:00.000',1,2,1,50,'Warm','New','2026-06-08 05:16:32.189',0,'2026-06-09 04:46:15.228',NULL),(1432,'Rabin Acharya','temp-986-3457406 @lms.local','986-3457406 ','2026-06-08 05:16:32.191','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'-',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.191',0,'2026-06-08 05:17:17.063',NULL),(1433,'Sarita kumari yadav ','temp-9817507516@lms.local','9817507516','2026-06-08 05:16:32.193','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'-',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.193',0,'2026-06-08 05:17:17.063',NULL),(1435,'Chandra rai','temp-9821777221@lms.local','9821777221','2026-06-08 05:16:32.198','Pragati',NULL,'3.43\n',NULL,NULL,NULL,NULL,NULL,'-',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.198',0,'2026-06-08 05:17:17.063',NULL),(1437,'Abina waiba ','temp-9861474831@lms.local','9861474831','2026-06-08 05:16:32.202','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.202',0,'2026-06-08 05:17:17.063',NULL),(1438,'Shristi basnet ','temp-9740201448@lms.local','9740201448','2026-06-08 05:16:32.204','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,1,'2026-06-09 00:00:00.000','2026-06-09 00:00:00.000',1,2,1,50,'Warm','New','2026-06-08 05:16:32.204',0,'2026-06-09 04:44:27.099',NULL),(1439,'Laxmi oli ','temp-9763850279@lms.local','9763850279','2026-06-08 05:16:32.206','Pragati',NULL,'\n[New Visit]: See ',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.206',0,'2026-06-08 05:17:17.063',NULL),(1440,'AKSHAN RAI','temp-9769374983@lms.local','9769374983','2026-06-08 05:16:32.208','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.208',0,'2026-06-08 05:17:17.063',NULL),(1441,'Januka Rokaya ','temp-9763849735@lms.local','9763849735','2026-06-08 05:16:32.210','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.210',0,'2026-06-08 05:17:17.063',NULL),(1442,'Bipi Bk','temp-9.18217E+11@lms.local','9.18217E+11','2026-06-08 05:16:32.212','Pragati',NULL,'Hh',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.212',0,'2026-06-08 05:17:17.063',NULL),(1443,'ramku','temp-99@lms.local','99','2026-06-08 05:16:32.214','Pragati',NULL,'df adfad ',NULL,NULL,NULL,NULL,NULL,'TCMIT',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.214',0,'2026-06-08 05:17:17.063',NULL),(1444,'ddf','temp-77@lms.local','77','2026-06-08 05:16:32.216','Pragati',NULL,'dkj d',NULL,NULL,NULL,NULL,NULL,'-',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.216',0,'2026-06-08 05:17:17.063',NULL),(1445,'Debika Pokharel','temp-9866180571@lms.local','9866180571','2026-06-08 05:16:32.219','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.219',0,'2026-06-08 05:17:17.063',NULL),(1446,'Miraka hang sanba ','temp-9761038093@lms.local','9761038093','2026-06-08 05:16:32.222','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.222',0,'2026-06-08 05:17:17.063',NULL),(1447,'Resham Roka ','temp-9844980923@lms.local','9844980923','2026-06-08 05:16:32.225','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.225',0,'2026-06-08 05:17:17.063',NULL),(1448,'Umesh kumal','temp-9745335196@lms.local','9745335196','2026-06-08 05:16:32.228','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.228',0,'2026-06-08 05:17:17.063',NULL),(1449,'Khil prasad lamichhane','temp-9761721133@lms.local','9761721133','2026-06-08 05:16:32.230','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.230',0,'2026-06-08 05:17:17.063',NULL),(1450,'Arjun sunar','temp-9743439550@lms.local','9743439550','2026-06-08 05:16:32.235','Pragati',NULL,'Yes',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.235',0,'2026-06-08 05:17:17.063',NULL),(1451,'Dawa dorje tmg ','temp-9763447657@lms.local','9763447657','2026-06-08 05:16:32.238','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.238',0,'2026-06-08 05:17:17.063',NULL),(1452,'NABRAJ GHISING ','temp-9763538056@lms.local','9763538056','2026-06-08 05:16:32.241','Pragati',NULL,'\n[New Visit]: All',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.241',0,'2026-06-08 05:17:17.063',NULL),(1453,'Daman shahi thakuree ','temp-976620973@lms.local','976620973','2026-06-08 05:16:32.244','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.244',0,'2026-06-08 05:17:17.063',NULL),(1454,'SUNAINA TELI ','temp-9807480226@lms.local','9807480226','2026-06-08 05:16:32.249','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.249',0,'2026-06-08 05:17:17.063',NULL),(1455,'Kushal dhamala','temp-9869164522@lms.local','9869164522','2026-06-08 05:16:32.252','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'TCMIT',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.252',0,'2026-06-08 05:17:17.063',NULL),(1456,'Abhigya Dhakal','temp-9803901464@lms.local','9803901464','2026-06-08 05:16:32.254','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'TCMIT',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.254',0,'2026-06-08 05:17:17.063',NULL),(1457,'Dipa Bhandari ','temp-9868093677@lms.local','9868093677','2026-06-08 05:16:32.256','Pragati',NULL,'4',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.256',0,'2026-06-08 05:17:17.063',NULL),(1458,'Rekha Bohara','temp-9826098323@lms.local','9826098323','2026-06-08 05:16:32.258','Pragati',NULL,'Rekha',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.258',0,'2026-06-08 05:17:17.063',NULL),(1459,'Kalindra Sarki','temp-9768216124@lms.local','9768216124','2026-06-08 05:16:32.260','Pragati',NULL,'Seeeee exam',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.260',0,'2026-06-08 05:17:17.063',NULL),(1460,'KRITI LAMICHHANE','temp-9843497244@lms.local','9843497244','2026-06-08 05:16:32.262','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.262',0,'2026-06-08 05:17:17.063',NULL),(1461,'Sabin Kumar Shrestha','temp-19766004992@lms.local','19766004992','2026-06-08 05:16:32.263','Pragati',NULL,'Rusult',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.263',0,'2026-06-08 05:17:17.063',NULL),(1462,'Prabhat Gharti magar','temp-9746513011@lms.local','9746513011','2026-06-08 05:16:32.265','Pragati',NULL,'\n[New Visit]: Result',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.265',0,'2026-06-08 05:17:17.063',NULL),(1463,'Binay Binay','temp-9813772099@lms.local','9813772099','2026-06-08 05:16:32.267','Pragati',NULL,'-',NULL,NULL,NULL,NULL,NULL,'Website',NULL,NULL,NULL,0,1,'2026-06-11 00:00:00.000','2026-06-11 00:00:00.000',1,3,1,50,'Warm','New','2026-06-08 05:16:32.267',0,'2026-06-09 04:29:50.112',NULL),(1464,'Sonam tamang','temp-19769488689@lms.local','19769488689','2026-06-08 05:16:32.269','Pragati',NULL,'-','','','','','','Website','','',NULL,0,0,NULL,NULL,1,1,1,50,'Warm','New','2026-06-08 05:16:32.269',0,'2026-06-08 05:29:17.628',NULL),(1465,'Ashim Limbu','temp-9816328333@lms.local','9816328333','2026-06-08 05:16:32.271','Pragati',NULL,'490','','','','dfdfdf','99','Website','','TCMIT',NULL,0,2,'2026-06-10 00:00:00.000','2026-06-10 00:00:00.000',1,1,1,50,'Warm','New','2026-06-08 05:16:32.271',0,'2026-06-09 04:28:56.294',NULL),(1466,'dd','d@gmail.com','99999','2026-06-08 05:32:01.678',NULL,NULL,'dfdf','College Visit',NULL,NULL,'kdf','999','tm','dfdf','SOBM',NULL,0,1,NULL,NULL,2,1,1,50,'Warm','New','2026-06-08 05:32:01.679',0,'2026-06-08 05:32:01.679',NULL),(1467,'rita','dd@ggg.com','878','2026-06-08 05:34:22.862',NULL,NULL,'dfdf','College Visit',NULL,NULL,'dfdf','98989','dfd','dfd','SOBM',NULL,0,1,NULL,NULL,3,1,2,50,'Warm','New','2026-06-08 05:34:22.863',0,'2026-06-08 05:34:22.863',NULL),(1468,'ccc','fdf@gdf','333','2026-06-09 04:16:41.419',NULL,NULL,'dffdf','College Visit',NULL,NULL,'dfd','2323','df','dfdf','TIC',NULL,0,1,NULL,NULL,8,1,2,50,'Warm','New','2026-06-09 04:16:41.420',0,'2026-06-09 04:16:41.420',NULL);
/*!40000 ALTER TABLE `Student` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `StudentVisit`
--

DROP TABLE IF EXISTS `StudentVisit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `StudentVisit` (
  `id` int NOT NULL AUTO_INCREMENT,
  `studentNumber` int NOT NULL,
  `visitDate` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `visitedWith` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `visitLocation` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `visitRemarks` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `visitStatus` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT 'Scheduled',
  `contactMethod` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `addedBy` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `feeDealt` double DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `StudentVisit_studentNumber_idx` (`studentNumber`),
  KEY `StudentVisit_visitDate_idx` (`visitDate`),
  CONSTRAINT `StudentVisit_studentNumber_fkey` FOREIGN KEY (`studentNumber`) REFERENCES `Student` (`studentNumber`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `StudentVisit`
--

LOCK TABLES `StudentVisit` WRITE;
/*!40000 ALTER TABLE `StudentVisit` DISABLE KEYS */;
INSERT INTO `StudentVisit` VALUES (1,3,'2026-06-03 06:35:12.843',NULL,'TCMIT','kkjk','Completed','Physical Visit','Self (Public Form)',NULL),(2,1466,'2026-06-08 05:32:01.683',NULL,'SOBM','dfdf','Completed','Physical Visit','Self (Public Form)',NULL),(3,1467,'2026-06-08 05:34:22.866',NULL,'SOBM','dfdf','Completed','Physical Visit','Self (Public Form)',NULL),(4,1465,'2026-06-08 05:39:45.988','dfdf','TIC','dfdf','Scheduled','Call','Pragati',99999),(5,1468,'2026-06-09 04:16:41.424',NULL,'TIC','dffdf','Completed','Physical Visit','Self (Public Form)',NULL),(6,1465,'2026-06-09 04:28:56.284','','','jkjk','Scheduled','Call','Administrator',9898),(7,1463,'2026-06-09 04:29:50.102','sds','TCMIT','dsdsd','Completed','Call','Administrator',99989),(8,1424,'2026-06-09 04:32:01.202','dfdf','TCMIT','dfdfdf','Completed','Physical Visit','Administrator',43434),(9,1438,'2026-06-09 04:44:27.087','','TIC','','Completed','Call','Pragati',9898989),(10,1431,'2026-06-09 04:45:03.371','gg','TCMIT','kjk','Scheduled','Call','Pragati',9898989),(11,1431,'2026-06-09 04:45:49.871','fbb','TCMIT','fbbv','Completed','Call','Pragati',5),(12,1431,'2026-06-09 04:46:15.221','gfggf','TIC','fggfg','Completed','Call','Pragati',990900);
/*!40000 ALTER TABLE `StudentVisit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `StudyProgram`
--

DROP TABLE IF EXISTS `StudyProgram`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `StudyProgram` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `brochureUrl` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `durationYears` int DEFAULT '4',
  `totalFee` double DEFAULT NULL,
  `totalCredits` int DEFAULT NULL,
  `levelId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `StudyProgram_levelId_fkey` (`levelId`),
  CONSTRAINT `StudyProgram_levelId_fkey` FOREIGN KEY (`levelId`) REFERENCES `Level` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `StudyProgram`
--

LOCK TABLES `StudyProgram` WRITE;
/*!40000 ALTER TABLE `StudyProgram` DISABLE KEYS */;
INSERT INTO `StudyProgram` VALUES (1,'BIT',NULL,4,990000,126,4),(2,'BCS ',NULL,4,990000,126,4),(3,'BHM',NULL,4,900000,126,4),(4,'BBA ',NULL,4,850000,126,4),(5,'MCS ',NULL,2,620000,72,5),(6,'MBA ',NULL,2,620000,72,5),(7,'BSc.CSIT',NULL,4,1190000,126,1),(8,'BCA ',NULL,4,760000,120,1),(9,'BBM',NULL,4,580000,120,1),(10,'BBS ',NULL,4,72000,120,1),(11,'BA/BSW',NULL,4,72000,120,1),(12,'+2 Science ',NULL,2,171000,72,3),(13,'+2 Management ',NULL,2,1380000,72,3),(14,'+2 Humanities ',NULL,2,104000,72,3),(15,'+2 Law ',NULL,2,104000,72,3);
/*!40000 ALTER TABLE `StudyProgram` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `SystemSetting`
--

DROP TABLE IF EXISTS `SystemSetting`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `SystemSetting` (
  `id` int NOT NULL AUTO_INCREMENT,
  `key` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `SystemSetting_key_key` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `SystemSetting`
--

LOCK TABLES `SystemSetting` WRITE;
/*!40000 ALTER TABLE `SystemSetting` DISABLE KEYS */;
/*!40000 ALTER TABLE `SystemSetting` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `User`
--

DROP TABLE IF EXISTS `User`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `User` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fullName` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `roleId` int DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `extension` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sipPassword` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `phoneNumber` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `contactPerson` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `User_username_key` (`username`),
  UNIQUE KEY `User_email_key` (`email`),
  KEY `User_roleId_fkey` (`roleId`),
  CONSTRAINT `User_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `Role` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `User`
--

LOCK TABLES `User` WRITE;
/*!40000 ALTER TABLE `User` DISABLE KEYS */;
INSERT INTO `User` VALUES (1,'admin','admin@texas-lms.com','prabin88184','Administrator','Admin',NULL,1,NULL,NULL,'2026-06-01 10:41:45.042','2026-06-04 07:40:45.971',NULL,NULL),(2,'sajha ','sajha@gmail.com','sajha','Sajha ','Agent',27,1,NULL,NULL,'2026-06-04 07:34:44.321','2026-06-04 07:34:44.321','9860688212','Sabin Baniya '),(3,'entrance park','entrancepark@gmail.com','entrancepark','Entrance Park ','Agent',27,1,NULL,NULL,'2026-06-04 07:36:47.203','2026-06-04 07:36:47.203','9843818178','Bishal Bhandari '),(4,'pragati','pragati@gmail.com','pragati','Pragati','Counsellor ',28,1,NULL,NULL,'2026-06-04 07:38:01.225','2026-06-04 07:44:43.582','9712089854',''),(5,'pelav','pelav@gmail.com','pelav','pelav','Call Center ',29,1,NULL,NULL,'2026-06-04 07:47:20.098','2026-06-04 07:47:20.098','98444',''),(6,'sagar','sagar@gmail.com','sagar','sagar','HOD',31,1,NULL,NULL,'2026-06-08 05:23:39.947','2026-06-08 05:23:39.947','98','');
/*!40000 ALTER TABLE `User` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `UserTarget`
--

DROP TABLE IF EXISTS `UserTarget`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `UserTarget` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `targetCount` int NOT NULL,
  `type` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `year` int NOT NULL,
  `periodValue` int NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `studyProgramId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UserTarget_userId_studyProgramId_type_year_periodValue_key` (`userId`,`studyProgramId`,`type`,`year`,`periodValue`),
  KEY `UserTarget_studyProgramId_fkey` (`studyProgramId`),
  CONSTRAINT `UserTarget_studyProgramId_fkey` FOREIGN KEY (`studyProgramId`) REFERENCES `StudyProgram` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `UserTarget_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `UserTarget`
--

LOCK TABLES `UserTarget` WRITE;
/*!40000 ALTER TABLE `UserTarget` DISABLE KEYS */;
/*!40000 ALTER TABLE `UserTarget` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Zone`
--

DROP TABLE IF EXISTS `Zone`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Zone` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Zone`
--

LOCK TABLES `Zone` WRITE;
/*!40000 ALTER TABLE `Zone` DISABLE KEYS */;
INSERT INTO `Zone` VALUES (1,'Green'),(2,'Red'),(3,'Yellow '),(4,'Admitted ');
/*!40000 ALTER TABLE `Zone` ENABLE KEYS */;
UNLOCK TABLES;
SET @@SESSION.SQL_LOG_BIN = @MYSQLDUMP_TEMP_LOG_BIN;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-06-16  8:34:17
