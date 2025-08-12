import { useState, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useReactTable, flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel } from '@tanstack/react-table';
import { Link } from 'react-router';

import axios from 'axios';
import { queryClient } from '../main';

import './Home.css';
import i_property from '@assets/icons/property.svg';
import i_payment from '@assets/icons/payment.svg';
import i_plus from '@assets/icons/plus.svg';
import i_contract from '@assets/icons/contract.svg';
import i_unit from '@assets/icons/unit.svg';
import i_income from '@assets/icons/income.svg';
// import i_more from '@assets/icons/more.svg';
import i_arrows from '@assets/icons/arrows.svg';



export function Properties() {
  const propsQuery = useQuery({
    queryKey: ['properties'],
    queryFn: async () => {
      const res = await axios.get('/api/properties');
      const { properties } = res.data.data;

      for (const property of properties) {
        property.income = 0;
        property.nContracts = 0;

        for (const unit of property.units) {
          unit.income = 0;

          for (const contract of unit.contracts) {
            unit.income += contract.fee / contract.interval;
          }

          property.income += unit.income;
          property.nContracts += unit.contracts.length;
        }
      }

      return properties;
    },
  });

  return (
    <section id="properties">
      <div className="sec-title">
        <img src={i_property} />
        <h2>العقارات</h2>

        <div className="sec-title-ctrl" onClick={() => { modalRef.current.hidden = false; }}>
          <button>إضافة عقار</button>
        </div>
      </div>

      <div className="props-grid">
        {propsQuery.isLoading ? new Array(3).fill().map((_, index) =>
          <div className="prop-card" key={index}>
              <h6 className="prop-badge skeleton">غرض</h6>

              <Link to="/" className="prop-name skeleton">اسم</Link>
            
              <div className="prop-stats">
                <div className="prop-stat prop-ctrcs skeleton" style={{ backgroundColor: "#A96424", }}>
                  <span className="stat-value numeric">عقود</span>
                  <img src={i_contract} />
                </div>

                <div className="prop-stat prop-units skeleton" style={{ backgroundColor: "#2854C5", }}>
                  <span className="stat-value numeric">وحدات</span>
                  <img src={i_unit} />
                </div>

                <div className="prop-stat prop-income col-span-2 skeleton" style={{ backgroundColor: "#314D1C", }}>
                  <span className="stat-value numeric">دخل</span>
                  <span className="stat-desc">شهريًا</span>
                  <img src={i_income} />
                </div>
              </div>
            </div>
        ) : propsQuery.data.map((property, index) => (
            <div className="prop-card" key={index}>
              <h6 className="prop-badge" title="الغرض">{property.purpose}</h6>

              <Link to={`/properties/${property._id}`} className="prop-name">{property.name}</Link>
            
              <div className="prop-stats">
                <div className="prop-stat prop-ctrcs" style={{ backgroundColor: "#A96424", }}>
                  <span className="stat-value numeric">{property.nContracts.toLocaleString()}</span>
                  <img src={i_contract} title="العقود" />
                </div>

                <div className="prop-stat prop-units" style={{ backgroundColor: "#2854C5", }}>
                  <span className="stat-value numeric">{property.units.length.toLocaleString()}</span>
                  <img src={i_unit} title="الوحدات" />
                </div>

                <div className="prop-stat prop-income col-span-2" style={{ backgroundColor: "#314D1C", }}>
                  <span className="stat-value numeric">{property.income.toLocaleString()}</span>
                  <span className="stat-desc">شهريًا</span>
                  <img src={i_income} title="الدخل" />
                </div>
              </div>
            </div>
          ))
        }
      </div>
    </section>
  )
}

const dateFormatter = new Intl.DateTimeFormat('ar-EG');

export function Orders() {
  const [columnFilters, setColumnFilters] = useState([
    { id: 'date', value: 'due' },
  ]);

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await axios.get('/api/orders');
      const { orders } = res.data.data;

      return orders;
    }
  });

  const handleMarkAsPaid = async (order) => {
    queryClient.setQueryData(['orders'], (old) => old.filter((item) => item != order));
    
    try {
      await axios.post(`/api/orders/${order._id}/pay`, {
        amount: order.payment.due.amount,
      });

    } catch (error) {
      queryClient.setQueryData(['orders'], (old) => [ ...old, order ]);
      // Does this pass a copy of old? Can I just reference ordersQuery.data in this case?
      // Is spreading faster or adding lists?
    }
  }

  const ordersTable = useReactTable({
    data: ordersQuery.isLoading ? [] : ordersQuery.data,
    columns: [
      {
        id: 'property',
        header: 'العقار',
        accessorKey: 'payment.contract.unit.property.name',
        footer: 'الاجمالي',
      },
      {
        id: 'unit',
        header: 'الوحدة',
        accessorKey: 'payment.contract.unit.position.number',
      },
      {
        id: 'client',
        header:'العميل',
        accessorKey: 'payment.contract.client',
      },
      {
        id: 'date',
        header: 'التاريخ',
        accessorKey: 'payment.due.date',
        cell: (context) => dateFormatter.format(new Date(context.getValue())),
        filterFn: (row, columnId, filterValue) => {
          const date = Date.parse(row.getValue(columnId));
          const present = new Date().setHours(0, 0, 0, 0);

          if (filterValue === 'due') return date === present;
          if (filterValue === 'upcoming') return date > present;
          if (filterValue === 'overdue') return date < present;
        },
        // sortDescFirst: true,
      },
      {
        id: 'amount',
        header: 'المبلغ',
        accessorKey: 'payment.due.amount',
        cell: (context) => context.getValue().toLocaleString(),
        footer: (context) => context.table.getFilteredRowModel().rows.reduce((sum, row) => sum += row.getValue(context.column.id), 0).toLocaleString(),
        sortDescFirst: true,
      },
      {
        id: 'action',
        cell: (context) => (
          <div className="ord-row-ctrl">
            <button className="mark-as-paid" onClick={ () => { handleMarkAsPaid(context.row.original) }}>تم الدفع</button>
            {/* <button className="more">
              <img src={i_more} />
            </button> */}
          </div>
        ),
        enableSorting: false,
      },
    ],
    initialState: {
      sorting: [
        {
          id: 'date',
          desc: false,
        },
        {
          id: 'property',
          desc: false,
        },
        {
          id: 'unit',
          desc: false,
        },
        {
          id: 'client',
          desc: false,
        },
        {
          id: 'amount',
          desc: true,
        },
      ],
    },
    state: {
      columnFilters,
    },
    enableMultiSort: true,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const period = ordersTable.getColumn('date');

  return (
    <section id="orders">
      <div className="sec-title">
        <img src={i_payment} />
        <h2>المدفوعات</h2>

        <div className="sec-title-ctrl btn-grp">
          <button disabled={ordersQuery.isLoading} className={period.getFilterValue() === "due" ? "active" : ""} onClick={() => { period.setFilterValue("due"); }}>
            <span>المستحقة</span>
          </button>
          <button disabled={ordersQuery.isLoading} className={period.getFilterValue() === "upcoming" ? "active" : ""} onClick={() => { period.setFilterValue("upcoming"); }}>
            <span>القادمة</span>
          </button>
          <button disabled={ordersQuery.isLoading} className={period.getFilterValue() === "overdue" ? "active" : ""} onClick={() => { period.setFilterValue("overdue"); }}>
            <span>المتأخرة</span>
          </button>
        </div>
      </div>

      <table className="ord-table">
        <thead>
          {ordersTable.getHeaderGroups().map((hGroup) => (
            <tr key={hGroup.id}>
              {hGroup.headers.map((header) => (
                <th key={header.id} style={!header.column.getCanSort() || ordersQuery.isLoading ? { pointerEvents: "none" } : {}} onClick={header.column.getToggleSortingHandler()}>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                  {header.column.getCanSort() && <img src={i_arrows} className={header.column.getIsSorted()}></img>}
                </th>
              ))}
            </tr>
          ))}
        </thead>

        <tbody>
          {ordersTable.getRowModel().rows.map((row) => (
            <tr key={row.id}>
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

export default function Home() {
  return (
    <>
      <Properties />
      <Orders />
    </>
  )
}
