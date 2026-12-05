import React, { FC } from "react";
import { Menu, Progress } from "antd";
import {
  UserOutlined,
  DashboardOutlined,
  SettingOutlined,
  DatabaseOutlined,
  BookOutlined,
  BorderlessTableOutlined,
  LineChartOutlined,
  LogoutOutlined,
  ExperimentOutlined,
} from "@ant-design/icons";

import { useNavigate, useLocation } from "react-router-dom";
import { ItemType } from "antd/lib/menu/hooks/useItems";
import { Authentication } from "../api/api";
import useGlobalStore, { GlobalStoreState } from "../stores/useGlobalstore";
import { selectQuickStartProgress } from "../helpers/quickStartCheck";
import Logo from "./base/Logo";
const CustomQuickStartMenuItem = ({
  progressPercent = 0,
}: {
  progressPercent: number;
}) => (
  <div className="flex justify-start items-center">
    <BookOutlined />
    <span className="ml-1 mr-4">Quick Start</span>
    <Progress
      percent={progressPercent}
      strokeColor="#4C90F0"
      trailColor="#2F343C"
      showInfo={false}
      size="small"
    />
  </div>
);

const SideBar: FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const totalProgress = useGlobalStore(selectQuickStartProgress);

  const handleLogoutClick = () => {
    Authentication.logout().then(() => {
      window.location.reload();
      navigate("/");
    });
  };

  const menuItemsBasic: ItemType[] = [
    {
      key: "/dashboard",
      icon: <DashboardOutlined />,
      label: "Dashboard",
      onClick: () => navigate("/dashboard"),
    },
    {
      key: "/experiments",
      icon: <ExperimentOutlined />,
      label: "Experiments",
      onClick: () => navigate("/experiments"),
    },
    {
      key: "/customers",
      icon: <UserOutlined />,
      label: "Customers",
      onClick: () => navigate("/customers"),
    },
    {
      key: "/plans",
      icon: <BorderlessTableOutlined />,
      label: "Plans",
      onClick: () => navigate("/plans"),
    },
    {
      key: "/add-ons",
      icon: <DatabaseOutlined />,
      label: "Add-ons",
      onClick: () => navigate("/add-ons"),
    },
    {
      key: "/metrics",
      icon: <LineChartOutlined />,

      label: "Metrics",
      onClick: () => navigate("/metrics"),
    },
    {
      type: "divider",
    },
    {
      label: "Docs",
      key: "/docs",
      icon: <BookOutlined />,
      onClick: () =>
        window.open(
          "https://docs.pulsearr.com",
          "_blank"
        ),
    },
  ];

  const menuItemsAdmin: ItemType[] = [
    {
      key: "/dashboard",
      icon: <DashboardOutlined />,
      label: "Dashboard",
      onClick: () => navigate("/dashboard"),
    },
    {
      key: "/experiments",
      icon: <ExperimentOutlined />,
      label: "Experiments",
      onClick: () => navigate("/experiments"),
    },
    {
      key: "/customers",
      icon: <UserOutlined />,
      label: "Customers",
      onClick: () => navigate("/customers"),
    },
    {
      key: "/plans",
      icon: <BorderlessTableOutlined />,
      label: "Plans",
      onClick: () => navigate("/plans"),
    },
    {
      key: "/add-ons",
      icon: <DatabaseOutlined />,
      label: "Add-ons",
      onClick: () => navigate("/add-ons"),
    },
    {
      key: "/metrics",
      icon: <LineChartOutlined />,
      label: "Metrics",
      onClick: () => navigate("/metrics"),
    },
    {
      type: "divider",
    },
    {
      label: "Docs",
      key: "/docs",
      icon: <BookOutlined />,
      onClick: () =>
        window.open(
          "https://docs.pulsearr.com",
          "_blank"
        ),
    },
    {
      key: "/settings",
      icon: <SettingOutlined />,
      label: "Settings",
      onClick: () => navigate("/settings/general"),
    },
  ];

  const bottomItems: ItemType[] =
    (import.meta as any).env.VITE_IS_DEMO === "true"
      ? [
          {
            key: "/quickstart",
            icon: <CustomQuickStartMenuItem progressPercent={totalProgress} />,
            onClick: () => navigate("/quickstart"),
          },
        ]
      : [
          {
            key: "/quickstart",
            icon: <CustomQuickStartMenuItem progressPercent={totalProgress} />,
            onClick: () => navigate("/quickstart"),
          },
          {
            type: "divider",
          },
          {
            key: "/logout",
            icon: <LogoutOutlined />,
            label: "Logout",
            onClick: handleLogoutClick,
          },
        ];

  const menuItems =
    (import.meta as any).env.VITE_IS_DEMO === "true"
      ? menuItemsBasic
      : menuItemsAdmin;

  return (
    <div
      className="h-screen flex flex-col justify-between"
      style={{
        position: "fixed",
        zIndex: 1,
        width: "200px",
        borderRight: "1px solid var(--pa-border)",
        background: "var(--pa-surface)",
      }}
    >
      <div>
        <div className="mt-[32px] pl-8">
          <Logo size={24} />
        </div>

        <div className="mt-24">
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            items={menuItems}
            style={{ background: "var(--pa-surface)" }}
          />
        </div>
      </div>

      <div className="mb-5">
        <Menu style={{ background: "var(--pa-surface)" }} items={bottomItems} />
      </div>
    </div>
  );
};

export default SideBar;
