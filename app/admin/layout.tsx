import { ReactNode } from 'react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin Portal - Garment Configurator',
  description: 'Administration portal for the 3D Garment Configurator',
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
