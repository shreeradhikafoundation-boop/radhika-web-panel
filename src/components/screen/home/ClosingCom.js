"use client";
import { getData, updateData } from '@/lib/services/firebaseService';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { v4 as uuidv4 } from 'uuid';
import {
  Avatar, Button, Space, Table, Typography, Modal,
  Form, Input, DatePicker, Tag, Divider, Image,
  Upload, Row, Col, App, Drawer,
} from 'antd';
import React, { useEffect, useState } from 'react';
import {
  EyeOutlined, EditOutlined, CheckCircleOutlined,
  UserOutlined, UploadOutlined, CalendarOutlined,
  FileTextOutlined, PictureOutlined, DeleteOutlined,
  FilePdfOutlined, ReloadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { db, storage } from '@/lib/firebase';
import ClosingPendingPayment from './ClosingMember/ClosingPendingPayment';
import AllClosingPendingPayment from './ClosingMember/AllClosingPendingPayment';
import ClosingFormPdfDraver from './ClosingMember/ClosingFormPdfDraver';
import ClosingBannerImageDrawer from './ClosingMember/ClosingBannerImageDrawer';
import EditPdfDataForm from './ClosingMember/EditPdfDataForm';

const { Text } = Typography;
const { TextArea } = Input;

// ── Tiny avatar with gradient color from name ─────────────────────────────
const AVATAR_COLORS = [
  ['#6366f1','#4f46e5'], ['#f97316','#ea580c'],
  ['#22c55e','#16a34a'], ['#0ea5e9','#0284c7'],
  ['#ec4899','#db2777'],
];
const avatarColor = (name = '') => AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

const MemberAvatar = ({ src, name, size = 32 }) => {
  const [colors] = avatarColor(name);
  return src ? (
    <Avatar src={src} size={size} icon={<UserOutlined />} />
  ) : (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: `linear-gradient(135deg, ${avatarColor(name)[0]}, ${avatarColor(name)[1]})`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontSize: size * 0.38, fontWeight: 700,
    }}>
      {(name || '?').charAt(0).toUpperCase()}
    </div>
  );
};

// ── Icon action button ────────────────────────────────────────────────────
const IconAction = ({ icon, onClick, title, danger }) => (
  <button
    onClick={onClick}
    title={title}
    style={{
      width: 28, height: 28, borderRadius: 7,
      border: `1px solid ${danger ? 'rgba(239,68,68,0.2)' : '#e2e8f0'}`,
      background: danger ? 'rgba(239,68,68,0.04)' : '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      cursor: 'pointer', color: danger ? '#ef4444' : '#64748b',
      transition: 'all 0.15s', fontSize: 13,
    }}
    onMouseEnter={e => {
      e.currentTarget.style.background = danger ? 'rgba(239,68,68,0.1)' : '#f5f3ff';
      e.currentTarget.style.borderColor = danger ? '#ef4444' : '#6366f1';
      e.currentTarget.style.color = danger ? '#ef4444' : '#6366f1';
    }}
    onMouseLeave={e => {
      e.currentTarget.style.background = danger ? 'rgba(239,68,68,0.04)' : '#fff';
      e.currentTarget.style.borderColor = danger ? 'rgba(239,68,68,0.2)' : '#e2e8f0';
      e.currentTarget.style.color = danger ? '#ef4444' : '#64748b';
    }}
  >
    {icon}
  </button>
);

// ── Main Component ────────────────────────────────────────────────────────
const ClosingCom = ({ user, selectedProgram }) => {
  const [allMembersData, setAllMembersData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isOpenDrawer, setIsOpenDrawer] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [editForm] = Form.useForm();
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const { message } = App.useApp();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isOpenBanner, setIsOpenBanner] = useState(false);
  const [isEditPdfDataOpen, setIsEditPdfDataOpen] = useState(false);

  const getClosingData = async () => {
    setIsLoading(true);
    if (!user || !selectedProgram) { setIsLoading(false); return; }
    try {
      const memberData = await getData(
        `/users/${user.uid}/programs/${selectedProgram?.id}/members`,
        [
          { field: 'active_flag', operator: '==', value: true },
          { field: 'delete_flag', operator: '==', value: false },
          { field: 'marriage_flag', operator: '==', value: true },
          { field: 'status', operator: 'in', value: ['closed', 'accepted'] },
        ],
        { field: 'closingAt', direction: 'desc' }
      );
      setAllMembersData(memberData);
    } catch {
      message.error('Failed to fetch data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user && selectedProgram) getClosingData();
  }, [user, selectedProgram]);

  const handleView = (record) => { setSelectedRecord(record); setViewModalVisible(true); };

  const handleEdit = (record) => {
    setSelectedRecord(record);
    editForm.setFieldsValue({
      marriage_date: record.marriage_date ? dayjs(record.marriage_date, 'DD-MM-YYYY') : null,
      closing_date: record.closing_date ? dayjs(record.closing_date, 'DD-MM-YYYY') : null,
      closingNotes: record.closingNotes || '',
    });
    setEditModalVisible(true);
    setSelectedFile(null);
    setFilePreview(null);
  };

  const handleEditPdfData = (record) => { setSelectedRecord(record); setIsEditPdfDataOpen(true); };

  const handleSavePdfData = async (updatedData) => {
    try {
      await updateData(
        `/users/${user.uid}/programs/${selectedProgram?.id}/members`,
        selectedRecord.id,
        { pdfData: { ...updatedData, updatedAt: new Date().toISOString() } }
      );
      message.success('PDF data updated successfully!');
      getClosingData();
      setIsEditPdfDataOpen(false);
    } catch {
      message.error('Failed to save PDF data.');
    }
  };

  const handleEditSubmit = async (values) => {
    try {
      const formattedValues = {
        marriage_date: values.marriage_date ? values.marriage_date.format('DD-MM-YYYY') : null,
        closing_date: values.closing_date ? values.closing_date.format('DD-MM-YYYY') : null,
        closingNotes: values.closingNotes,
        updatedAt: new Date().toISOString(),
      };
      if (selectedFile) {
        try {
          formattedValues.invitationCardURL = await uploadInvitationCard(selectedFile);
        } catch {
          message.error('Failed to upload invitation card'); return;
        }
      }
      await updateData(
        `/users/${user.uid}/programs/${selectedProgram?.id}/members`,
        selectedRecord.id,
        formattedValues
      );
      message.success('Closing details updated successfully');
      setEditModalVisible(false);
      setSelectedFile(null);
      setFilePreview(null);
      getClosingData();
    } catch {
      message.error('Failed to update closing details');
    }
  };

  const handleFileSelect = (file) => {
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!allowed.includes(file.type)) { message.error('Invalid file type.'); return false; }
    if (file.size > 5 * 1024 * 1024) { message.error('Max 5MB allowed.'); return false; }
    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      const r = new FileReader();
      r.onload = (e) => setFilePreview(e.target.result);
      r.readAsDataURL(file);
    } else { setFilePreview(null); }
    return false;
  };

  const uploadInvitationCard = async (file) => {
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `users/${user.uid}/programs/${selectedProgram?.id}/members/${selectedRecord.id}/invitation_cards/invitation_${uuidv4()}.${ext}`;
      const snap = await uploadBytes(ref(storage, path), file);
      return await getDownloadURL(snap.ref);
    } finally { setUploading(false); }
  };

  // ── Table columns ────────────────────────────────────────────────────────
  const columns = [
    {
      title: 'Member',
      dataIndex: 'displayName',
      key: 'displayName',
      render: (text, record) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <MemberAvatar src={record.photoURL} name={text} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>{text}</div>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{record.fatherName}</div>
          </div>
        </div>
      ),
    },
    {
      title: 'Reg No',
      dataIndex: 'registrationNumber',
      key: 'registrationNumber',
      render: (v) => (
        <span style={{
          fontSize: 11, fontWeight: 600, color: '#6366f1',
          background: 'rgba(99,102,241,0.08)', padding: '2px 8px', borderRadius: 6,
        }}>{v}</span>
      ),
    },
    {
      title: 'Marriage Date',
      dataIndex: 'marriage_date',
      key: 'marriage_date',
      render: (v) => <span style={{ fontSize: 13, color: '#475569' }}>{v || '—'}</span>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (v) => (
        <span style={{
          fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 6,
          background: v === 'closed' ? '#dcfce7' : '#dbeafe',
          color: v === 'closed' ? '#16a34a' : '#2563eb',
          textTransform: 'capitalize',
        }}>{v}</span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      fixed: 'right',
      width: 160,
      render: (_, record) => (
        <div style={{ display: 'flex', gap: 5 }}>
          <IconAction icon={<EyeOutlined />} onClick={() => handleView(record)} title="View Details" />
          <IconAction icon={<EditOutlined />} onClick={() => handleEdit(record)} title="Edit Closing" />
          <IconAction icon={<FilePdfOutlined />} onClick={() => handleEditPdfData(record)} title="Edit PDF Data" />
          <IconAction icon={<CheckCircleOutlined />} onClick={() => { setSelectedRecord(record); setIsDrawerOpen(true); }} title="Pay Status" />
        </div>
      ),
    },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
        .cc-root { font-family: 'Plus Jakarta Sans', -apple-system, sans-serif; }
        .cc-card {
          background: #fff;
          border-radius: 14px;
          border: 1px solid #e2e8f0;
          overflow: hidden;
        }
        .cc-card-head {
          display: flex; align-items: center; justify-content: space-between;
          padding: 16px 20px;
          border-bottom: 1px solid #f1f5f9;
        }
        .cc-card-title {
          font-size: 15px; font-weight: 700; color: #0f172a;
          display: flex; align-items: center; gap: 8px;
        }
        .cc-green-dot {
          width: 8px; height: 8px; border-radius: 50%; background: #22c55e;
        }
        .cc-root .ant-table { font-family: 'Plus Jakarta Sans', -apple-system, sans-serif !important; }
        .cc-root .ant-table-thead > tr > th {
          background: #f8fafc !important;
          font-size: 11.5px !important;
          font-weight: 600 !important;
          color: #64748b !important;
          letter-spacing: 0.4px !important;
          text-transform: uppercase !important;
          border-bottom: 1px solid #e2e8f0 !important;
          padding: 10px 16px !important;
        }
        .cc-root .ant-table-tbody > tr > td {
          padding: 12px 16px !important;
          border-top: 1px solid #f1f5f9 !important;
          border-bottom: none !important;
        }
        .cc-root .ant-table-tbody > tr:hover > td { background: #fafbff !important; }
        .cc-root .ant-table-footer,
        .cc-root .ant-pagination { padding: 12px 20px !important; }
        .cc-root .ant-pagination-item-active { 
          background: #6366f1 !important; 
          border-color: #6366f1 !important;
        }
        .cc-root .ant-pagination-item-active a { color: #fff !important; }
        .cc-head-btn {
          height: 32px; border-radius: 8px; border: 1px solid #e2e8f0;
          background: #fff; padding: 0 12px; font-size: 12px; font-weight: 600;
          color: #334155; cursor: pointer; font-family: inherit;
          display: flex; align-items: center; gap: 5px; transition: all .15s;
        }
        .cc-head-btn:hover { border-color: #6366f1; color: #6366f1; background: #f5f3ff; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
        .info-box {
          border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px;
          background: #fafbff;
        }
        .info-box-label { font-size: 11px; font-weight: 600; color: #94a3b8; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.4px; }
        .info-box-value { font-size: 14px; color: #1e293b; font-weight: 500; }
      `}</style>

      <div className="cc-root">
        <div className="cc-card">
          {/* Card Header */}
          <div className="cc-card-head">
            <div className="cc-card-title">
              <span className="cc-green-dot" />
              Closed Cases
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="cc-head-btn" onClick={() => setIsOpenDrawer(true)}>
                <CheckCircleOutlined /> Pay Status
              </button>
              <button className="cc-head-btn" onClick={getClosingData}>
                <ReloadOutlined /> Refresh
              </button>
            </div>
          </div>

          {/* Table */}
          <Table
            columns={columns}
            dataSource={allMembersData}
            rowKey="id"
            pagination={{
              pageSize: 5,
              showSizeChanger: false,
              showTotal: (total) => `Total ${total} members`,
            }}
            scroll={{ x: 800 }}
            loading={isLoading}
            locale={{ emptyText: 'No closed cases found' }}
          />
        </div>

        {/* ── Drawers ── */}
        <Drawer
          title="Member Pay Status"
          placement="right"
          onClose={() => setIsDrawerOpen(false)}
          open={isDrawerOpen}
          width={1200}
        >
          {isDrawerOpen && <ClosingPendingPayment selectedRecord={selectedRecord} />}
        </Drawer>

        <AllClosingPendingPayment
          open={isOpenDrawer}
          setOpen={setIsOpenDrawer}
          closingMemberList={allMembersData}
        />

        {selectedRecord && (
          <EditPdfDataForm
            open={isEditPdfDataOpen}
            onClose={() => { setIsEditPdfDataOpen(false); setSelectedRecord(null); }}
            memberData={selectedRecord}
            selectedProgram={selectedProgram}
            onSave={handleSavePdfData}
            user={user}
          />
        )}

        <ClosingBannerImageDrawer
          open={isOpenBanner}
          onClose={() => setIsOpenBanner(false)}
          memberData={selectedRecord}
          selectedProgram={selectedProgram}
          user={user}
        />

        <ClosingFormPdfDraver
          closingMembers={allMembersData}
          user={user}
          open={isOpen}
          setOpen={setIsOpen}
          memberData={selectedRecord}
          selectedProgram={selectedProgram}
        />

        {/* ── View Modal ── */}
        <Modal
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {selectedRecord && <MemberAvatar src={selectedRecord?.photoURL} name={selectedRecord?.displayName} size={28} />}
              <span style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                {selectedRecord?.displayName || 'Closing Details'}
              </span>
            </div>
          }
          open={viewModalVisible}
          onCancel={() => setViewModalVisible(false)}
          footer={[
            <Button key="close" onClick={() => setViewModalVisible(false)}>Close</Button>,
            <Button key="edit" type="primary" onClick={() => { setViewModalVisible(false); handleEdit(selectedRecord); }}
              style={{ background: '#6366f1', borderColor: '#6366f1' }}>
              Edit Details
            </Button>,
          ]}
          width={680}
          styles={{ body: { padding: '20px 24px' } }}
        >
          {selectedRecord && (
            <div>
              {/* Header strip */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '14px 16px', background: '#f8faff',
                borderRadius: 10, marginBottom: 20,
                border: '1px solid #e2e8f0',
              }}>
                <MemberAvatar src={selectedRecord.photoURL} name={selectedRecord.displayName} size={52} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a' }}>{selectedRecord.displayName}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                    Reg: {selectedRecord.registrationNumber} &nbsp;·&nbsp; {selectedRecord.gender}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    {selectedRecord.ageGroupRange && (
                      <span style={{ fontSize: 11, fontWeight: 600, background: '#dbeafe', color: '#2563eb', padding: '2px 8px', borderRadius: 6 }}>
                        {selectedRecord.ageGroupRange}
                      </span>
                    )}
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6,
                      background: selectedRecord.joinFeesDone ? '#dcfce7' : '#fee2e2',
                      color: selectedRecord.joinFeesDone ? '#16a34a' : '#dc2626',
                    }}>
                      {selectedRecord.joinFeesDone ? 'Fees Paid' : 'Fees Pending'}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <Button type="primary" size="small" onClick={() => setIsOpen(true)}
                    style={{ background: '#6366f1', borderColor: '#6366f1', fontSize: 12 }}>
                    Closing PDF
                  </Button>
                  <Button size="small" icon={<PictureOutlined />} onClick={() => handleEditPdfData(selectedRecord)}
                    style={{ fontSize: 12 }}>
                    Banner
                  </Button>
                </div>
              </div>

              {/* PDF Data summary */}
              {selectedRecord.pdfData && (
                <div style={{ background: '#fafbff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 16px', marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    PDF Data Summary
                  </div>
                  <div className="info-grid">
                    <div><div className="info-box-label">Document No</div><div className="info-box-value">{selectedRecord.pdfData.documentNumber || '—'}</div></div>
                    <div><div className="info-box-label">Date</div><div className="info-box-value">{selectedRecord.pdfData.date || '—'}</div></div>
                    <div><div className="info-box-label">Total Donation</div><div className="info-box-value">₹{selectedRecord.pdfData?.donationCalculations?.totalBeforeDeduction?.toLocaleString('en-IN') || '0'}</div></div>
                    <div><div className="info-box-label">Final Amount</div><div className="info-box-value">₹{selectedRecord.pdfData?.donationCalculations?.finalAmount?.toLocaleString('en-IN') || '0'}</div></div>
                  </div>
                </div>
              )}

              {/* Closing details */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Closing Details
                </div>
                <div className="info-grid">
                  <div className="info-box">
                    <div className="info-box-label">Marriage Date</div>
                    <div className="info-box-value">{selectedRecord.marriage_date || 'Not set'}</div>
                  </div>
                  <div className="info-box">
                    <div className="info-box-label">Closing Date</div>
                    <div className="info-box-value">{selectedRecord.closing_date || 'Not set'}</div>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {selectedRecord.closingNotes && (
                <div style={{ background: '#fafbff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 14px', marginBottom: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Closing Notes</div>
                  <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{selectedRecord.closingNotes}</div>
                </div>
              )}

              {/* Invitation card */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Invitation Card</div>
                {selectedRecord.invitationCardURL ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <Image src={selectedRecord.invitationCardURL} alt="Invitation" style={{ maxWidth: 280, borderRadius: 8 }} />
                    <a href={selectedRecord.invitationCardURL} target="_blank" rel="noreferrer"
                      style={{ fontSize: 12, color: '#6366f1' }}>Open in new tab</a>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '24px 0', border: '2px dashed #e2e8f0', borderRadius: 8 }}>
                    <PictureOutlined style={{ fontSize: 28, color: '#cbd5e1', display: 'block', marginBottom: 6 }} />
                    <span style={{ fontSize: 12, color: '#94a3b8' }}>No invitation card uploaded</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>

        {/* ── Edit Modal ── */}
        <Modal
          title={
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>Edit Closing Details</div>
          }
          open={editModalVisible}
          onCancel={() => { setEditModalVisible(false); setSelectedFile(null); setFilePreview(null); }}
          onOk={() => editForm.submit()}
          confirmLoading={uploading}
          width={580}
          okText="Save Changes"
          okButtonProps={{ style: { background: '#6366f1', borderColor: '#6366f1' } }}
        >
          <Form form={editForm} layout="vertical" onFinish={handleEditSubmit}>
            {selectedRecord && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 14px', background: '#f8faff',
                borderRadius: 10, border: '1px solid #e2e8f0', marginBottom: 18,
              }}>
                <MemberAvatar src={selectedRecord.photoURL} name={selectedRecord.displayName} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>{selectedRecord.displayName}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{selectedRecord.registrationNumber} · {selectedRecord.fatherName}</div>
                </div>
              </div>
            )}

            <Row gutter={14}>
              <Col span={12}>
                <Form.Item label="Marriage Date" name="marriage_date">
                  <DatePicker format="DD-MM-YYYY" style={{ width: '100%' }} placeholder="Select date" allowClear />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="Closing Date" name="closing_date">
                  <DatePicker format="DD-MM-YYYY" style={{ width: '100%' }} placeholder="Select date" allowClear />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="Closing Notes" name="closingNotes">
              <TextArea rows={3} placeholder="Enter closing notes..." showCount maxLength={500} />
            </Form.Item>

            <Divider style={{ margin: '12px 0', fontSize: 12, color: '#94a3b8' }}>Invitation Card</Divider>

            {selectedRecord?.invitationCardURL && !selectedFile && (
              <div style={{ marginBottom: 12, textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>Current card:</div>
                <Image src={selectedRecord.invitationCardURL} width={120} style={{ borderRadius: 8 }} />
              </div>
            )}

            {filePreview && (
              <div style={{ marginBottom: 12, textAlign: 'center' }}>
                <Image src={filePreview} width={120} style={{ borderRadius: 8 }} />
                <br />
                <Button type="text" danger icon={<DeleteOutlined />} onClick={() => { setSelectedFile(null); setFilePreview(null); }} style={{ marginTop: 6, fontSize: 12 }}>
                  Remove
                </Button>
              </div>
            )}

            <Form.Item label="Upload New Invitation Card">
              <Upload accept=".jpg,.jpeg,.png,.pdf" beforeUpload={handleFileSelect} showUploadList={false} maxCount={1}>
                <Button icon={<UploadOutlined />} block disabled={uploading} style={{ borderRadius: 8, borderStyle: 'dashed' }}>
                  {uploading ? 'Uploading...' : 'Select File (JPG / PNG / PDF, max 5MB)'}
                </Button>
              </Upload>
              {selectedFile && (
                <div style={{ marginTop: 8, padding: '6px 10px', background: '#f0f4ff', borderRadius: 7, fontSize: 12, color: '#6366f1' }}>
                  {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                </div>
              )}
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </>
  );
};

export default ClosingCom;