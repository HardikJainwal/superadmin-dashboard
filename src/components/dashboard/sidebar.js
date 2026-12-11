'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthManager } from '@/lib/auth-manager';
import { SectionManager, SECTION_CONFIG, SECTIONS } from '@/lib/section-manager';

import {
  LayoutDashboard,
  Users,
  Settings,
  Building2,
  Bell,
  Flame,
  HelpCircle,
  Stethoscope,
  FileText,
  Zap,
  ShieldCheck,
  UserCog,
  UserPlus,
  Calendar,
  ClipboardList,
  ArrowLeftRight,
  MessageSquare,
  ShieldPlus,
  Ticket,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';


// ─── Shared group: user queries / delete-profile requests ──────────────────
// Added to every section. Remove from a section below if not needed there.

const SUPPORT_GROUP = {
  label: 'Support',
  items: [
    { id: 'queries', label: 'User Queries', icon: MessageSquare, href: '/dashboard/contact-support' },
  ],
};

// ─── Shared group: promo codes ─────────────────────────────────────────────
// Added to every section. Remove from a section below if not needed there.

const PROMO_GROUP = {
  label: 'Promotions',
  items: [
    { id: 'promo-codes', label: 'Promo Codes', icon: Ticket, href: '/dashboard/promo-codes' },
  ],
};

// ─── All menu items grouped by section ─────────────────────────────────────

const SECTION_MENUS = {
  [SECTIONS.CORPORATE]: [
    {
      label: 'Main',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
      ],
    },
    {
      label: '⚙️ Initial Setup',
      subtitle: 'Create these first — they are global',
      items: [
        { id: 'corporate-features', label: '⚡ Features', icon: Zap, href: '/dashboard/corporate-features' },
        { id: 'corporate-permissions', label: '🛡️ Permissions', icon: ShieldCheck, href: '/dashboard/corporate-permissions' },
      ],
    },
    {
      label: '🏢 Org Onboarding',
      subtitle: 'Follow these steps in order',
      items: [
        { id: 'create-org', label: '① Create Organization', icon: Building2, href: '/dashboard/createCorporate' },
        { id: 'company-config', label: '② Company Config', icon: Settings, href: '/dashboard/company-config' },
        { id: 'create-admin', label: '③ Create Admin', icon: UserCog, href: '/dashboard/create-admin' },
        { id: 'create-user', label: '④ Create User', icon: UserPlus, href: '/dashboard/create-user' },
      ],
    },
    {
      label: '🔧 Org Configuration',
      subtitle: 'Configure after onboarding',
      items: [
        { id: 'org-features', label: 'Org Features', icon: Zap, href: '/dashboard/org-features' },
        { id: 'role-management', label: '🛡️ Role Management', icon: ShieldPlus, href: '/dashboard/role-management' },
        { id: 'admin-roles', label: '🔐 Admin RBAC', icon: ShieldCheck, href: '/dashboard/admin-roles' },
        { id: 'corporate-community', label: 'Corporate Community', icon: Users, href: '/dashboard/corporate-community' },
        { id: 'corporate-resources', label: 'Resources', icon: FileText, href: '/dashboard/corporate-resources' },
        { id: 'corporate-events', label: 'Events', icon: Calendar, href: '/dashboard/corporate-events' },
        { id: 'corporate-surveys', label: 'Surveys', icon: ClipboardList, href: '/dashboard/corporate-surveys' },
        { id: 'corporate-coach-assign', label: 'Coach Assignment', icon: Stethoscope, href: '/dashboard/corporate-coach-assign' },
        
      ],
    },
    PROMO_GROUP,
    SUPPORT_GROUP,
  ],

  [SECTIONS.SCHOOL]: [
    {
      label: 'Main',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
      ],
    },
    {
      label: 'Management',
      items: [
        { id: 'users', label: 'Role Based Users', icon: Users, href: '/dashboard/users' },
      ],
    },
    {
      label: 'School Management',
      items: [
        { id: 'school-groups', label: 'School Groups', icon: Building2, href: '/dashboard/school-groups' },
        { id: 'school-posts', label: 'School Posts', icon: Building2, href: '/dashboard/school-posts' },
        { id: 'get-community', label: 'School Post Details', icon: Building2, href: '/dashboard/get-community' },
        { id: 'active-challange', label: 'Active Challenge', icon: Flame, href: '/dashboard/active-challange' },
        { id: 'add-resource', label: 'Add Resources', icon: Building2, href: '/dashboard/add-resource' },
        { id: 'add-equipment', label: 'Add Equipment', icon: Stethoscope, href: '/dashboard/add-equipment' },
        { id: 'coach-assign', label: 'Coach Assign', icon: Building2, href: '/dashboard/coach-assign' },
        { id: 'add-tips', label: 'Add Daily Tips', icon: Building2, href: '/dashboard/add-tips' },
        { id: 'create-program', label: 'Create Program', icon: Building2, href: '/dashboard/create-program' },
        { id: 'quiz-modules', label: 'Quiz Modules', icon: Building2, href: '/dashboard/quiz-modules' },
      ],
    },
    PROMO_GROUP,
    SUPPORT_GROUP,
    {
      label: 'Other',
      items: [
        { id: 'notifications', label: 'Notifications', icon: Bell, href: '/dashboard/notifications' },
        { id: 'settings', label: 'Settings', icon: Settings, href: '/dashboard/settings' },
        { id: 'help', label: 'Help & Support', icon: HelpCircle, href: '/dashboard/help' },
      ],
    },
  ],

  
  [SECTIONS.WEBSITE]: [
    {
      label: 'Main',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
      ],
    },
    {
      label: 'Website Management',
      items: [
        { id: 'blogs', label: 'Blog Posts', icon: FileText, href: '/dashboard/blogs' },
        { id: 'coaches', label: 'All Coaches', icon: UserCog, href: '/dashboard/Allcoaches' },
        { id: 'all-users', label: 'All Users', icon: Users, href: '/dashboard/users' },
      ],
    },
    PROMO_GROUP,
    SUPPORT_GROUP,
  ],
};

// ─── Sidebar Component ──────────────────────────────────────────────────────

export default function Sidebar({ isOpen }) {
  const pathname = usePathname();
  const router = useRouter();

  const currentUser = typeof window !== 'undefined' ? AuthManager.getUser() : null;
  const activeSection = typeof window !== 'undefined' ? SectionManager.getSection() : null;
  const sectionConfig = activeSection ? SECTION_CONFIG[activeSection] : null;
  const menuItems = activeSection ? (SECTION_MENUS[activeSection] || []) : [];

  const userInitials = currentUser?.name
    ? currentUser.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'SA';

  const handleSwitchSection = () => {
    SectionManager.clearSection();
    router.push('/dashboard/select');
  };

  return (
    <aside
      className={`${isOpen ? 'w-64' : 'w-0'} border-r bg-background transition-all duration-300 overflow-hidden flex-shrink-0`}
    >
      <div className="flex h-full flex-col">
        {/* Logo/Brand + Section chip */}
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <h2 className="text-base font-semibold truncate flex-1">Admin Panel</h2>
          {sectionConfig && (
            <span
              style={{
                background: sectionConfig.bgLight,
                color: sectionConfig.color,
                fontSize: 10,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 99,
                letterSpacing: '0.3px',
                whiteSpace: 'nowrap',
                textTransform: 'uppercase',
              }}
            >
              {sectionConfig.icon} {sectionConfig.label}
            </span>
          )}
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-auto py-4">
          <nav className="grid gap-6 px-2">
            {menuItems.map((section, idx) => (
              <div key={idx}>
                <h3 className="mb-1 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {section.label}
                </h3>
                {section.subtitle && (
                  <p className="mb-2 px-4 text-[10px] text-muted-foreground/70 leading-tight">
                    {section.subtitle}
                  </p>
                )}
                <div className="grid gap-1">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;

                    return (
                      <Link key={item.id} href={item.href}>
                        <Button
                          variant={isActive ? 'secondary' : 'ghost'}
                          className="w-full justify-start"
                        >
                          <Icon className="mr-2 h-4 w-4" />
                          {item.label}
                        </Button>
                      </Link>
                    );
                  })}
                </div>
                {idx < menuItems.length - 1 && <Separator className="mt-4" />}
              </div>
            ))}
          </nav>
        </div>

        {/* Switch Section Button */}
        <div className="border-t px-3 py-3">
          <button
            onClick={handleSwitchSection}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              borderRadius: 10,
              border: '1.5px dashed #e5e7eb',
              background: 'transparent',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              color: '#6b7280',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#6366f1';
              e.currentTarget.style.color = '#6366f1';
              e.currentTarget.style.background = '#f0f0ff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#e5e7eb';
              e.currentTarget.style.color = '#6b7280';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <ArrowLeftRight size={14} />
            Switch Section
          </button>
        </div>

        {/* User Profile at Bottom */}
        <div className="border-t p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              <AvatarFallback>{userInitials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">{currentUser?.name || 'Super Admin'}</p>
              <p className="text-xs text-muted-foreground truncate">{currentUser?.email || ''}</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}