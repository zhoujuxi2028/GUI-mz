import { hashPassword } from '../shared/password.js';

export const ALL_FEATURES = [
  'user:list',
  'user:create',
  'user:edit',
  'user:disable',
  'user:reset-password',
  'user:seal',
];

const NOW = '2026-12-16T00:00:00.000Z';

/**
 * 种子数据：2 租户、5 角色、组织树、岗位、6 个用户。
 * 初始密码统一 Demo@2026（spec 第 5 节）。
 */
export function buildSeedData(initialPassword = 'Demo@2026') {
  const passwordHash = hashPassword(initialPassword);
  const baseUser = {
    roleIds: [],
    postIds: [],
    status: 'ENABLED',
    passwordHash,
    mustChangePassword: false,
    tokenVersion: 0,
    createdAt: NOW,
    updatedAt: NOW,
  };

  return {
    nextUserId: 7,
    tenants: [
      { id: 'tenant-1', name: '云杉科技', packageId: 'pkg-enterprise' },
      { id: 'tenant-2', name: '远山集团', packageId: 'pkg-basic' },
    ],
    packages: [
      { id: 'pkg-enterprise', name: '企业版', features: [...ALL_FEATURES] },
      { id: 'pkg-basic', name: '基础版', features: ['user:list'] },
    ],
    roles: [
      {
        id: 'role-admin',
        tenantId: 'tenant-1',
        name: '系统管理员',
        features: [...ALL_FEATURES],
        dataScope: 'DEPT_AND_CHILD',
        customDeptIds: [],
      },
      {
        id: 'role-dept',
        tenantId: 'tenant-1',
        name: '部门经理',
        features: [...ALL_FEATURES],
        dataScope: 'DEPT',
        customDeptIds: [],
      },
      {
        id: 'role-viewer',
        tenantId: 'tenant-1',
        name: '查看者',
        features: ['user:list'],
        dataScope: 'DEPT',
        customDeptIds: [],
      },
      {
        id: 'role-editor',
        tenantId: 'tenant-1',
        name: '编辑者',
        features: ['user:list', 'user:edit'],
        dataScope: 'DEPT_AND_CHILD',
        customDeptIds: [],
      },
      {
        id: 'role-guest',
        tenantId: 'tenant-1',
        name: '访客',
        features: [],
        dataScope: 'SELF',
        customDeptIds: [],
      },
    ],
    orgs: [
      { id: 'org-1', tenantId: 'tenant-1', parentId: null, name: '云杉科技总部' },
      { id: 'org-2', tenantId: 'tenant-1', parentId: 'org-1', name: '研发部' },
      { id: 'org-3', tenantId: 'tenant-1', parentId: 'org-1', name: '市场部' },
      { id: 'org-4', tenantId: 'tenant-1', parentId: 'org-1', name: '财务部' },
      { id: 'org-5', tenantId: 'tenant-1', parentId: 'org-2', name: '前端组' },
      { id: 'org-6', tenantId: 'tenant-1', parentId: 'org-2', name: '后端组' },
    ],
    posts: [
      { id: 'post-fe', name: '前端工程师' },
      { id: 'post-be', name: '后端工程师' },
      { id: 'post-qa', name: '测试工程师' },
    ],
    users: [
      {
        ...baseUser,
        id: 1,
        tenantId: 'tenant-1',
        name: '管理员',
        phone: '13800000001',
        orgId: 'org-1',
        roleIds: ['role-admin'],
      },
      {
        ...baseUser,
        id: 2,
        tenantId: 'tenant-1',
        name: '部门经理',
        phone: '13800000002',
        orgId: 'org-2',
        roleIds: ['role-dept'],
      },
      {
        ...baseUser,
        id: 3,
        tenantId: 'tenant-1',
        name: '张伟',
        phone: '13800000003',
        orgId: 'org-5',
        roleIds: ['role-viewer'],
        postIds: ['post-fe'],
      },
      {
        ...baseUser,
        id: 4,
        tenantId: 'tenant-1',
        name: '李娜',
        phone: '13800000004',
        orgId: 'org-6',
        roleIds: ['role-editor'],
        postIds: ['post-be'],
      },
      {
        ...baseUser,
        id: 5,
        tenantId: 'tenant-1',
        name: '王强',
        phone: '13800000005',
        orgId: 'org-3',
        roleIds: ['role-viewer'],
        postIds: ['post-qa'],
      },
      {
        ...baseUser,
        id: 6,
        tenantId: 'tenant-1',
        name: '周敏',
        phone: '13800000006',
        orgId: 'org-3',
        roleIds: ['role-guest'],
      },
    ],
  };
}
