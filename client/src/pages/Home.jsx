//- React Ecosystem
import { useState } from 'react';
import { Link } from 'react-router';

//- TanStack
import { useQuery } from '@tanstack/react-query';
import { useReactTable, flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel } from '@tanstack/react-table';

//- Globals
import {
  server,
  queryClient,
} from '@lib/index.js';

//- Assets & Styles
import './Home.css';
import {
  i_arrows,
  i_calendar,
  i_contract,
  i_income,
  i_payment,
  i_property,
  i_unit,
} from '@assets/icons/index.js';



//- Constants
const format = {
  money: new Intl.NumberFormat('en-US'),
  date: new Intl.DateTimeFormat('ar-EG'),
}



export function Properties() {
  const propsQuery = useQuery({
    queryKey: ['properties'],
    queryFn: async () => {
      const { properties } = (await server.get('api/properties')).data.data;
      
      return properties;
    },
  });

  return (
    <section id="properties">
      {/* Title */}
      <div className="sec-title">
        <img src={i_property} />
        <h2>العقارات</h2>

        {/* Control */}
        <div className="sec-title-ctrl">
          <button>إضافة عقار</button>
        </div>
      </div>

      <div className="props-grid">
        {!propsQuery.isLoading && propsQuery.data.map((property, index) => (
          <div key={index} className="prop-card">
            {/* Badge */}
            <h6 title="الغرض" className="prop-badge">{property.purpose}</h6>

            {/* Name */}
            <Link to={`properties/${property._id}`} className="prop-name">{property.name}</Link>
          
            {/* Statistics */}
            <div className="prop-stats">
              {/* Contracts */}
              <div className="prop-stat" style={{ backgroundColor: "#A96424", }}>
                <span className="stat-value">{format.money.format(property.units.contracts.count)}</span>
                <img title="العقود" src={i_contract} />
              </div>

              {/* Units */}
              <div className="prop-stat" style={{ backgroundColor: "#2854C5", }}>
                <span className="stat-value">{format.money.format(property.units.count)}</span>
                <img title="الوحدات" src={i_unit} />
              </div>

              {/* Income */}
              <div className="prop-stat col-span-2" style={{ backgroundColor: "#314D1C", }}>
                <span className="stat-value">{format.money.format(property.units.contracts.income)}</span>
                <span className="stat-desc">شهريًا</span>
                <img title="الدخل" src={i_income} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}



export function Orders() {
  const [columnFilters, setColumnFilters] = useState([
    { id: 'date', value: 'due', },
  ]);

  const [sorting, setSorting] = useState([
    { id: 'date', desc: false, },
  ]);

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { orders } = (await server.get('api/orders')).data.data;

      return orders;
    }
  });

  const handleMarkAsPaid = async (order) => {
    queryClient.setQueryData(['orders'], (old) => old.filter((item) => item != order));

    try {
      await server.post(`api/orders/${order._id}/pay`, {
        amount: order.payment.due.amount,
      });

    } catch (error) {
      queryClient.setQueryData(['orders'], (old) => [...old, order]);
    }
  }

  const ordersTable = useReactTable({
    data: ordersQuery.isLoading ? [] : ordersQuery.data,
    columns: [
      { 
        id: 'select',
        header: (context) => <input type='checkbox' checked={context.table.getIsAllRowsSelected()} onChange={context.table.getToggleAllRowsSelectedHandler()} />,
        cell: (context) => <input type='checkbox' checked={context.row.getIsSelected()} onChange={context.row.getToggleSelectedHandler()} />,
        enableSorting: false,
      },
      {
        id: 'property',
        header: 'العقار',
        accessorKey: 'payment.contract.unit.property.name',
        footer: 'الإجمالي',
      },
      {
        id: 'unit',
        header: 'الوحدة',
        accessorKey: 'payment.contract.unit.position.number',
      },
      {
        id: 'client',
        header: 'العميل',
        accessorKey: 'payment.contract.client.name',
      },
      {
        id: 'date',
        header: 'التاريخ',
        accessorKey: 'payment.due.date',
        cell: (context) => format.date.format(new Date(context.getValue())),
        filterFn: (row, columnId, filterValue) => {
          const date = Date.parse(row.getValue(columnId));
          const present = new Date().setHours(0, 0, 0, 0);

          if (filterValue === 'due') return date === present;
          if (filterValue === 'upcoming') return date > present;
          if (filterValue === 'overdue') return date < present;
        },
      },
      {
        id: 'amount',
        header: 'المبلغ',
        accessorKey: 'payment.due.amount',
        cell: (context) => format.money.format(context.getValue()),
        footer: (context) => format.money.format(context.table.getRowModel().rows.reduce((sum, row) => sum += row.getValue(context.column.id), 0)),
        sortDescFirst: true,
      },
      {
        id: 'action',
        cell: (context) => (
          <div className="ord-row-ctrl">
            <button className="mark-as-paid" onClick={() => { handleMarkAsPaid(context.row.original); }}>تم الدفع</button>
          </div>
        ),
        enableSorting: false,
      },
    ],
    state: {
      columnFilters,
      sorting,
    },
    onColumnFiltersChange: setColumnFilters,
    onSortingChange: setSorting,
    enableRowSelection: true,
    sortDescFirst: false,
    enableMultiSort: true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const section = ordersTable.getColumn('date');
  const setSection = (sectionNew) => {
    section.setFilterValue(sectionNew);
    ordersTable.resetRowSelection();
  }

  return (
    <section id="orders">
      {/* Table Control */}
      <div className="sec-title">
        <img src={i_payment} />
        <h2>المدفوعات</h2>

        <div className="sec-title-ctrl">
          <button disabled={ordersQuery.isLoading} className={section.getFilterValue() === "due" ? "active" : "inactive"} onClick={() => { setSection("due"); }}>
            <span>المستحقة</span>
          </button>
          <button disabled={ordersQuery.isLoading} className={section.getFilterValue() === "upcoming" ? "active" : "inactive"} onClick={() => { setSection("upcoming"); }}>
            <span>القادمة</span>
          </button>
          <button disabled={ordersQuery.isLoading} className={section.getFilterValue() === "overdue" ? "active" : "inactive"} onClick={() => { setSection("overdue"); }}>
            <span>المتأخرة</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <table className="ord-table">
        <thead>
          {ordersTable.getHeaderGroups().map((hGroup) => (
            <tr key={hGroup.id} className="headers">
              {hGroup.headers.map((header) => (
                <th key={header.id} id={header.id} style={ordersQuery.isLoading ? { pointerEvents: "none" } : {}}>
                  {header.column.getCanSort() ? (
                    <button onClick={header.column.getToggleSortingHandler()}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <div className={`sort-icon ${header.column.getIsSorted() || "unsorted"}`}>
                        <img src={i_arrows}></img>
                        {sorting.length > 1 && <span>{sorting.findIndex((column) => column.id === header.id) + 1 || null}</span>}
                      </div>
                    </button>
                  ) : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>

        <tbody>
          {ordersTable.getRowModel().rows.map((row) => (
            <tr key={row.id} className={row.getIsSelected() ? "selected" : "unselected"} onClick={(e) => { (e.ctrlKey || e.metaKey) && row.toggleSelected(); }}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>

        <tfoot>
          {ordersTable.getFooterGroups().map((fGroup) => (
            <tr key={fGroup.id}>
              {fGroup.headers.map((header) => (
                <th key={header.id}>
                  {flexRender(header.column.columnDef.footer, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </tfoot>
      </table>
    </section>
  )
}

export function Month() {
  const [sorting, setSorting] = useState([
    { id: 'date', desc: false, },
  ]);

  const monthQuery = useQuery({
    queryKey: ['month'],
    queryFn: async () => {
      const { payments } = (await server.get('api/payments/month')).data.data;

      return payments;
    }
  });

  const handleMarkAsPaid = async (payment) => {
    await server.post(`api/payments/${payment._id}/pay`, {
      amount: payment.due.amount,
    });

    monthQuery.refetch();
  }

  const monthTable = useReactTable({
    data: monthQuery.isLoading ? [] : monthQuery.data,
    columns: [
      { 
        id: 'select',
        header: (context) => <input type='checkbox' checked={context.table.getIsAllRowsSelected()} onChange={context.table.getToggleAllRowsSelectedHandler()} />,
        cell: (context) => <input type='checkbox' checked={context.row.getIsSelected()} onChange={context.row.getToggleSelectedHandler()} />,
        enableSorting: false,
      },
      {
        id: 'property',
        header: 'العقار',
        accessorKey: 'contract.unit.property.name',
        footer: 'الإجمالي',
      },
      {
        id: 'unit',
        header: 'الوحدة',
        accessorKey: 'contract.unit.position.number',
      },
      {
        id: 'client',
        header: 'العميل',
        accessorKey: 'contract.client.name',
      },
      {
        id: 'date',
        header: 'التاريخ',
        accessorKey: 'due.date',
        cell: (context) => format.date.format(new Date(context.getValue())),
      },
      {
        id: 'amount',
        header: 'المبلغ',
        accessorKey: 'due.amount',
        cell: (context) => format.money.format(context.getValue()),
        footer: (context) => format.money.format(context.table.getRowModel().rows.reduce((sum, row) => sum += row.getValue(context.column.id), 0)),
        sortDescFirst: true,
      },
      {
        id: 'action',
        cell: (context) => context.row.original.paid ? (
          <>
          <span style={{ background: 'green', paddingInline: '0.2rem', color: 'white'}}>مدفوع</span>
          <button onClick={() => { server.post(`api/payments/${context.row.original._id}/cancel`); monthQuery.refetch(); }}>إلغاء</button>
          </>
        ) : (
          <div className="ord-row-ctrl">
            <button className="mark-as-paid" onClick={() => { handleMarkAsPaid(context.row.original); }} style={{ paddingInline: '1rem'}}>دفع</button>
          </div>
        ),
        enableSorting: false,
      },
    ],
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    enableRowSelection: true,
    sortDescFirst: false,
    enableMultiSort: true,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <section id="orders">
      {/* Table Control */}
      <div className="sec-title">
        <img src={i_calendar} />
        <h2>جدول الشهر الطبي</h2>
      </div>

      {/* Table */}
      <table className="ord-table">
        <thead>
          {monthTable.getHeaderGroups().map((hGroup) => (
            <tr key={hGroup.id} className="headers">
              {hGroup.headers.map((header) => (
                <th key={header.id} id={header.id} style={monthQuery.isLoading ? { pointerEvents: "none" } : {}}>
                  {header.column.getCanSort() ? (
                    <button onClick={header.column.getToggleSortingHandler()}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <div className={`sort-icon ${header.column.getIsSorted() || "unsorted"}`}>
                        <img src={i_arrows}></img>
                        {sorting.length > 1 && <span>{sorting.findIndex((column) => column.id === header.id) + 1 || null}</span>}
                      </div>
                    </button>
                  ) : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>

        <tbody>
          {monthTable.getRowModel().rows.map((row) => (
            <tr key={row.id} className={row.getIsSelected() ? "selected" : "unselected"} onClick={(e) => { (e.ctrlKey || e.metaKey) && row.toggleSelected(); }}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>

        <tfoot>
          {monthTable.getFooterGroups().map((fGroup) => (
            <tr key={fGroup.id}>
              {fGroup.headers.map((header) => (
                <th key={header.id}>
                  {flexRender(header.column.columnDef.footer, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </tfoot>
      </table>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Properties />
      <Orders />
      <Month />
    </>
  )
}
