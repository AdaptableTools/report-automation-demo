import { useRef } from 'react';
import {
  Adaptable,
  AdaptableApi,
  AdaptableOptions,
  AdaptableReadyInfo,
} from '@adaptabletools/adaptable-react-aggrid';
import {
  GridOptions,
  AllEnterpriseModule,
  ValidationModule,
  themeBalham,
} from 'ag-grid-enterprise';

import '@adaptabletools/adaptable-react-aggrid/index.css';
import '@adaptabletools/adaptable-react-aggrid/themes/dark.css';

import { rowData, WebFramework } from './data';
import { columnDefs } from './columns';

const gridOptions: GridOptions<WebFramework> = {
  theme: themeBalham,
  defaultColDef: {
    resizable: true,
    sortable: true,
    editable: true,
    filter: true,
    floatingFilter: true,
  },
  columnDefs,
  rowData,
  sideBar: true,
  suppressMenuHide: true,
  columnMenu: 'new',
  cellSelection: true,
  statusBar: {
    statusPanels: [
      { statusPanel: 'agTotalRowCountComponent', align: 'left' },
      { statusPanel: 'agFilteredRowCountComponent' },
      {
        key: 'Center Panel',
        statusPanel: 'AdaptableStatusPanel',
        align: 'center',
      },
    ],
  },
  columnTypes: {
    github: {},
    'issue-pr': {},
  },
};

const adaptableOptions: AdaptableOptions<WebFramework> = {
  primaryKey: 'id',
  adaptableId: 'report-automation-demo!',
  exportOptions: {
    appendFileTimestamp: true,
    exportDateFormat: 'yyyy-dd-MM',
    exportDataFormat: 'formattedValue',
  },
  stateOptions: {
    loadState: () => Promise.resolve({}),
    persistState: () => Promise.resolve(),
  },
  initialState: {
    Dashboard: {
      Tabs: [
        {
          Name: 'Reports',
          Toolbars: ['Export'],
        },
      ],
    },
    StatusBar: {
      StatusBars: [
        {
          Key: 'Center Panel',
          StatusBarPanels: ['Export'],
        },
      ],
    },
    Theme: { CurrentTheme: 'dark' },
    Export: {
      CurrentReport: 'All Data',
      CurrentFormat: 'CSV',
      Reports: [
        {
          Name: 'Popular Frameworks',
          ReportColumnScope: 'ScopeColumns',
          ReportRowScope: 'ExpressionRows',
          Scope: { ColumnIds: ['name', 'language', 'github_stars', 'license'] },
          Query: { BooleanExpression: '[github_stars] > 50000' },
        },
      ],
    },
    Schedule: {
      ReportSchedules: [
        {
          Name: 'Scheduled All Data Export',
          ScheduleType: 'Report',
          ReportName: 'All Data',
          ReportFormat: 'CSV',
          ExportDestination: 'Download',
          Schedule: {
            // Fires every 2 minutes for easy demo — set minute to next even minute
            Hour: new Date().getHours(),
            Minute: Math.ceil((new Date().getMinutes() + 2) / 2) * 2,
            DaysOfWeek: [
              'Monday',
              'Tuesday',
              'Wednesday',
              'Thursday',
              'Friday',
              'Saturday',
              'Sunday',
            ],
          },
        },
      ],
    },
    FormatColumn: {
      FormatColumns: [
        {
          Name: 'formatColumn-created_at',
          Scope: { ColumnIds: ['created_at'] },
          DisplayFormat: {
            Formatter: 'DateFormatter',
            Options: { Pattern: 'yyyyMMdd' },
          },
        },
      ],
    },
    Layout: {
      CurrentLayout: 'Standard Layout',
      Layouts: [
        {
          Name: 'Standard Layout',
          TableColumns: [
            'name',
            'language',
            'github_stars',
            'license',
            'has_projects',
            'has_pages',
            'created_at',
            'has_wiki',
            'updated_at',
            'pushed_at',
            'github_watchers',
            'week_issue_change',
          ],
          AutoSizeColumns: true,
        },
      ],
    },
  },
};

export default function App() {
  const adaptableApiRef = useRef<AdaptableApi>(null);

  return (
    <div style={{ display: 'flex', flexFlow: 'column', height: '100vh' }}>
      <Adaptable.Provider
        gridOptions={gridOptions}
        adaptableOptions={adaptableOptions}
        modules={[AllEnterpriseModule, ValidationModule]}
        onAdaptableReady={(readyInfo: AdaptableReadyInfo) => {
          adaptableApiRef.current = readyInfo.adaptableApi;
          // Expose the API globally so Playwright can access it
          (window as any).__adaptableApi = readyInfo.adaptableApi;
          console.log(
            '[report-automation-demo] AdapTable ready. API exposed on window.__adaptableApi'
          );
        }}
      >
        <Adaptable.UI style={{ flex: 'none' }} />
        <Adaptable.AgGridReact />
      </Adaptable.Provider>
    </div>
  );
}
