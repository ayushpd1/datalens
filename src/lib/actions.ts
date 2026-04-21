"use server";

import { getConnectionString, getConnections, getMetadata, saveConnection as saveMockConnection } from "./fakeDb";

export const getDbInventory = async () => {
  const metadata = getMetadata();
  return {
    tables: metadata.counts.map((count) => ({ table_name: count.table_name })),
    columns: metadata.schema.map((column) => ({
      table_name: column.table_name,
      column_name: column.column_name,
      data_type: column.data_type,
    })),
  };
};

export const getConnectionStringById = async (id: string, userId: string) => {
  return getConnectionString(id, userId);
};

export const saveConnection = async (values: {
  userId: string;
  name: string;
  provider: string;
  uri: string;
}) => {
  return saveMockConnection(values);
};

export const getUserConnections = async (userId: string) => {
  return { success: true, data: getConnections(userId) };
};
