import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Home,
  Users,
  Lock,
  BookOpenCheck,
  CalendarCheck,
  FolderOpenDot,
  MessageSquare,
  GraduationCap,
  CreditCard,
  Menu,
  X,
  Bell,
  Settings,
  User,
  Search,
  ChevronDown,
  ChevronRight,
  UserPlus,
  UserCheck,
  Plus,
  BarChart3,
  FileText,
  ShoppingCart,
  TrendingUp,
  Calendar,
  DollarSign,
  LogOut,
} from "lucide-react";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  const { user, logout, hasPermission } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [expandedSections, setExpandedSections] = React.useState<string[]>([
    "customers",
  ]);

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const navigation = [
    {
      name: "Dashboard",
      href: "/",
      icon: Home,
      type: "single" as const,
      permission: "analytics.read",
    },
    {
      name: "Projects",
      icon: FolderOpenDot,
      type: "section" as const,
      id: "projects",
      permission: "projects.read",
      children: [
        {
          name: "All Projects",
          href: "/projects",
          icon: FolderOpenDot,
          permission: "projects.read",
        },
      ],
    },

    {
      name: "Assessments",
      icon: BookOpenCheck,
      type: "section" as const,
      id: "milk",
      permission: "assessments.read",
      children: [
        {
          name: "All Assesments",
          href: "/assessments",
          icon: BookOpenCheck,
          permission: "assessments.read",
        },
      ],
    },
    {
      name: "Grades",
      icon: GraduationCap,
      type: "section" as const,
      id: "sales",
      permission: "grades.read",
      children: [
        {
          name: "All Grades",
          href: "/grades",
          icon: GraduationCap,
          permission: "grades.read",
        },
      ],
    },
    {
      name: "Feedback",
      icon: MessageSquare,
      type: "section" as const,
      id: "feedback",
      permission: "feedback.read",
      children: [
        {
          name: "All Feedback",
          href: "/feedback",
          icon: MessageSquare,
          permission: "feedback.read",
        },
      ],
    },
    {
      name: "Users",
      icon: Users,
      type: "section" as const,
      id: "users",
      permission: "users.read",
      children: [
        {
          name: "All Users",
          href: "/users",
          icon: Users,
          permission: "users.read",
        },
      ],
    },

    {
      name: "System Logs",
      href: "/logs",
      icon: FileText,
      type: "single" as const,
      permission: "audit_logs.read",
    },
  ];

  // Filter navigation items based on user permissions
  const filteredNavigation = navigation.filter((item) => {
    if (item.type === "single") {
      return !item.permission || hasPermission(item.permission);
    } else {
      // For sections, check if user has permission for the section or any of its children
      const hasMainPermission =
        !item.permission || hasPermission(item.permission);
      const hasChildPermission = item.children.some(
        (child) => !child.permission || hasPermission(child.permission)
      );
      return hasMainPermission || hasChildPermission;
    }
  });

  // Filter children based on permissions
  const getFilteredChildren = (children: any[]) => {
    return children.filter(
      (child) => !child.permission || hasPermission(child.permission)
    );
  };

  const isActive = (path: string) => {
    if (path === "/" && location.pathname === "/") return true;
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  const isParentActive = (children: any[]) => {
    return children.some((child) => isActive(child.href));
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0 transition-transform duration-200 ease-in-out`}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-center h-16  left-0 p-4 bg-gradient-to-r bg-[#2f4f9e] border-b border-[#2f4f9e]">
          <div className="flex items-center">
            <div className="w-8 h-8  rounded-lg flex items-center justify-center mr-1">
              {/* <Lock className="h-5 w-5 text-blue-600" /> */}
              <img src="/logo.jpeg" alt="" className="h-auto w-24 " />
            </div>
            <h1 className="text-xl font-bold text-white">Secure PMS</h1>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-4 px-3 pb-20 overflow-y-auto h-full">
          <div className="space-y-1">
            {filteredNavigation.map((item) => {
              if (item.type === "single") {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                      isActive(item.href)
                        ? "bg-blue-50 text-blue-700 shadow-sm  ml-1"
                        : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                  >
                    <Icon
                      className={`mr-3 h-5 w-5 ${
                        isActive(item.href) ? "text-blue-600" : "text-gray-400"
                      }`}
                    />
                    {item.name}
                  </Link>
                );
              }

              // Section with children
              const Icon = item.icon;
              const isExpanded = expandedSections.includes(item.id);
              const filteredChildren = getFilteredChildren(item.children);
              const hasActiveChild = isParentActive(filteredChildren);

              // Don't render section if no children are visible
              if (filteredChildren.length === 0) {
                return null;
              }

              return (
                <div key={item.name} className="space-y-1">
                  <button
                    onClick={() => toggleSection(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                      hasActiveChild
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                  >
                    <div className="flex items-center">
                      <Icon
                        className={`mr-3 h-5 w-5 ${
                          hasActiveChild ? "text-blue-600" : "text-gray-400"
                        }`}
                      />
                      {item.name}
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-gray-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-gray-400" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="ml-6 space-y-1">
                      {filteredChildren.map((child) => {
                        const ChildIcon = child.icon;
                        return (
                          <Link
                            key={child.name}
                            to={child.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={`flex items-center px-3 py-2 text-sm rounded-lg transition-all duration-200 ${
                              isActive(child.href)
                                ? "bg-blue-100 text-blue-700 font-medium "
                                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                            }`}
                          >
                            <ChildIcon
                              className={`mr-3 h-4 w-4 ${
                                isActive(child.href)
                                  ? "text-blue-600"
                                  : "text-gray-400"
                              }`}
                            />
                            {child.name}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-r bg-[#2f4f9e] border-b border-blue-500">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
              <User className="h-4 w-4 text-gray-600" />
            </div>
            <Link to="/profile" className="flex items-center ml-2">
              <div className="ml-3">
                <p className="text-sm font-medium text-white">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-300">
                  {user?.roles?.[0] || "User"}
                </p>
              </div>
            </Link>

            <button
              onClick={handleLogout}
              className="ml-auto p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
          <div className="flex items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            {/* Mobile menu button */}
            <div className="flex items-center lg:hidden">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 transition-colors"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
              <h1 className="ml-3 text-xl font-bold text-blue-600">
                Secure PMS
              </h1>
            </div>

            {/* Search Bar */}
            <div className="hidden sm:block flex-1 max-w-lg mx-4">
              <div className="relative"></div>
            </div>

            {/* Header Actions */}
            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <Link
                to="/notifications"
                className="relative p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Bell className="h-5 w-5" />

                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </Link>

              {/* Profile */}
              <div className="hidden sm:flex items-center">
                <Link to="/profile" className="flex items-center">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900">
                      {user?.firstName} {user?.lastName}
                    </p>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="ml-3 p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile menu overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
};

export default Layout;
