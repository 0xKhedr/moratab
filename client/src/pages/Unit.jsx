//- React Ecosystem
import { useState } from 'react';
import { useParams, Link } from 'react-router';

//- Tanstack
import  { useQuery } from '@tanstack/react-query';
import { useReactTable, getCoreRowModel } from '@tanstack/react-table';

//- Globals
import {
    server,
} from '@lib/index.js';

//- Assets & Styles
import './Unit.css';



//- Constants
const format = {
    money: new Intl.NumberFormat('en-US'),
    date: new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long' }),
}



export function Information() {
    const path = useParams();

    const unitQuery = useQuery({
        queryKey: ['unit', path.unitId],
        queryFn: async () => {
            const { unit } = (await server.get(`api/units/${path.unitId}`)).data.data;
            
            return unit;
        }
    });

    return (
        !unitQuery.isLoading && (
            <section id="unit-information">
                <h1>{unitQuery.data.name ?? `وحدة ${unitQuery.data.position.number}`}</h1>
            </section>
        )
    )
}

export function Contracts() {
     const path = useParams();

    const contractsQuery = useQuery({
        queryKey: ['contracts', path.unitId],
        queryFn: async () => {
            const { contracts }  = (await server.get(`/api/contracts`, {
                params: {
                    unit: path.unitId,
                },
            })).data.data;

            return contracts;
        },
    });

    const contractsTable = useReactTable({
        data: contractsQuery.isLoading ? [] : contractsQuery.data,
        columns: [
            {
                id: 'id',
                accessorKey: '_id',
            },
            {
                id: 'client',
                accessorKey: 'client.name',
            },
            {
                id: 'start-date',
                accessorFn: (row) => format.date.format(new Date(row.start)),
            },
            {
                id: 'end-date',
                accessorKey: 'end',
                accessorFn: (row) => format.date.format(new Date(row.end)),
            },
            {
                id: 'fee',
                accessorFn: (row) => format.money.format(row.fee),
            },
            {
                id: 'interval',
                accessorKey: 'interval',
            },
            {
                id: 'system',
                accessorFn: (row) => row.isMonthly ? 'اشهُر' : 'ايام',
            }
        ],
        getCoreRowModel: getCoreRowModel(),
    });

    const contract = !contractsQuery.isLoading && contractsQuery.data[0];
    
    return (
       <section id="contracts">
        <div className="ctrcs-list">
            {contractsTable.getRowModel().rows.map((row, index) => (
                <div key={index} className="ctrc-card">
                    <div className="ctrc-client col-span-2">
                        <span className="ctrc-label">العميل</span>
                        <Link to={`contracts/${row.getValue('id')}`} className="ctrc-field">{row.getValue('client')}</Link>
                        <span className="ctrc-label">قام بإستئجار الوحدة</span>
                    </div>

                    <div className="ctrc-date ctrc-start">
                        <span className="ctrc-label">اعتبارا من تاريخ</span>
                        <span className="ctrc-field">{row.getValue('start-date')}</span>
                    </div>
                    <div className="ctrc-date ctrc-end">
                        <span className="ctrc-label">حتي تاريخ</span>
                        <span className="ctrc-field">{row.getValue('end-date')}</span>
                    </div>

                    <div className="ctrc-fee">
                        <span className="ctrc-label">علي ان يدفع مبلغ و قدره</span>
                        <span className="ctrc-field">{row.getValue('fee')}</span>
                    </div>
                    <div className="ctrc-interval">
                        <span className="ctrc-label">يسدد دوريًا كل</span>
                        <span className="ctrc-field">{row.getValue('interval')}</span>
                        <span className="ctrc-label">{row.getValue('system')}</span>
                    </div>
                </div>
            ))}
            
        </div>
       </section>
    )
}

export default function Unit() {
    return (
        <div id="unit-page">
            <Information />
            <Contracts />
        </div>
    )
}
