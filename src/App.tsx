import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { DesktopSidebar } from './components/DesktopSidebar';
import { HomeView } from './components/HomeView';
import { RiwayatView } from './components/RiwayatView';
import { MengajarView } from './components/MengajarView';
import { QrSiswaView } from './components/QrSiswaView';
import { ProfilView } from './components/ProfilView';
import { NotificationsSheet } from './components/NotificationsSheet';
import { AdminDashboard } from './components/AdminDashboard';
import { DataMuridView } from './components/DataMuridView';
import { RiwayatKelasView } from './components/RiwayatKelasView';
import { useAttendanceData } from './hooks/useAttendanceData';
import type { AppRoute } from './types';

function TeacherWorkspace() {
  const { profile, signOutUser, updateProfileFields, changePassword } = useAuth();
  const data = useAttendanceData();
  const [route, setRoute] = useState<AppRoute>('home');
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = data.notifications.filter((n) => !n.read).length;
  const todaySchedules = data.schedules.filter((s) => s.date === data.todayDate);
  const todayStudentScans = data.studentAttendances.filter(
    (s) => s.date === data.todayDate
  );

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex flex-col lg:flex-row">
      {route !== 'qr-siswa' && (
        <DesktopSidebar
          route={route}
          onNavigate={setRoute}
          profile={profile}
          unreadCount={unreadCount}
          onOpenNotifications={() => setNotifOpen(true)}
          onSignOut={() => void signOutUser()}
        />
      )}

      <main className="flex-1 min-w-0">
        {route === 'home' && (
          <HomeView
            profile={profile}
            todayRecord={data.todayRecord}
            todaySchedules={todaySchedules}
            todayStudentScans={todayStudentScans}
            unreadCount={unreadCount}
            onOpenNotifications={() => setNotifOpen(true)}
            onNavigate={setRoute}
            onCheckIn={data.checkInToday}
            onCheckOut={data.checkOutToday}
            onUpdateLocationSettings={updateProfileFields}
          />
        )}

        {route === 'riwayat' && (
          <RiwayatView
            records={data.attendanceRecords}
            unreadCount={unreadCount}
            onBack={() => setRoute('home')}
            onOpenNotifications={() => setNotifOpen(true)}
            onRefresh={data.refreshData}
            onSubmitLeaveOrSick={data.submitLeaveOrSick}
          />
        )}

        {route === 'mengajar' && (
          <MengajarView
            todayDate={data.todayDate}
            schedules={data.schedules}
            unreadCount={unreadCount}
            onBack={() => setRoute('home')}
            onOpenNotifications={() => setNotifOpen(true)}
            onRefresh={data.refreshData}
            onCreateSchedule={data.createSchedule}
            onSeedSamples={data.seedSampleSchedules}
            onStartSchedule={data.startSchedule}
            onFinishSchedule={data.finishSchedule}
            onDeleteSchedule={data.deleteSchedule}
          />
        )}

        {route === 'data-murid' && (
          <DataMuridView
            todayDate={data.todayDate}
            students={data.students}
            studentAttendances={data.studentAttendances}
            unreadCount={unreadCount}
            onBack={() => setRoute('home')}
            onOpenNotifications={() => setNotifOpen(true)}
            onAddStudent={data.addStudent}
            onSeedStudents={data.seedSampleStudents}
            onOpenQrScanner={() => setRoute('qr-siswa')}
          />
        )}

        {route === 'riwayat-kelas' && (
          <RiwayatKelasView
            schedules={data.schedules}
            studentAttendances={data.studentAttendances}
            unreadCount={unreadCount}
            onBack={() => setRoute('home')}
            onOpenNotifications={() => setNotifOpen(true)}
            onRefresh={data.refreshData}
            onNavigateMengajar={() => setRoute('mengajar')}
          />
        )}

        {route === 'qr-siswa' && (
          <QrSiswaView
            todayDate={data.todayDate}
            students={data.students}
            studentAttendances={data.studentAttendances}
            onBack={() => setRoute('home')}
            onAddStudent={data.addStudent}
            onSeedStudents={data.seedSampleStudents}
            onRecordScan={data.recordStudentScan}
            onDeleteAttendance={data.deleteStudentAttendance}
          />
        )}

        {route === 'profil' && (
          <ProfilView
            profile={profile}
            unreadCount={unreadCount}
            onBack={() => setRoute('home')}
            onOpenNotifications={() => setNotifOpen(true)}
            onUpdateProfile={updateProfileFields}
            onChangePassword={changePassword}
            onSignOut={signOutUser}
          />
        )}
      </main>

      <NotificationsSheet
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={data.notifications}
        onMarkRead={data.markNotificationRead}
        onMarkAllRead={data.markAllNotificationsRead}
      />
    </div>
  );
}

function MainApp() {
  const {
    user,
    profile,
    authMode,
    adminToken,
    isAuthenticated,
    authReady,
    profileLoading,
    signOutUser,
  } = useAuth();

  if (!authReady || (user && profileLoading && !profile)) {
    return (
      <div className="min-h-screen bg-[#1E46B8] flex flex-col items-center justify-center text-white gap-3">
        <div className="w-10 h-10 rounded-full border-3 border-white/30 border-t-white animate-spin" />
        <p className="text-sm font-semibold tracking-wide">Memuat Absensi SMAN 1 Julok...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  if (authMode === 'admin' && adminToken) {
    return (
      <AdminDashboard
        adminToken={adminToken}
        profile={profile}
        onSignOut={signOutUser}
      />
    );
  }

  return <TeacherWorkspace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
