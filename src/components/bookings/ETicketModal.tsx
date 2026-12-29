import React, { useRef, useState, useEffect } from 'react';
import { X, Download, Plane } from 'lucide-react';
import Barcode from 'react-barcode';
import * as htmlToImage from 'html-to-image';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';
import { getCityName } from '../../utils/airportCities';

interface ETicketModalProps {
  booking: any;
  onClose: () => void;
  autoDownload?: 'ticket' | 'invoice' | 'both' | null;
  onAutoDownloadComplete?: () => void;
}

export default function ETicketModal({ booking, onClose, autoDownload, onAutoDownloadComplete }: ETicketModalProps) {
  const componentRef = useRef<HTMLDivElement>(null);
  const [viewType, setViewType] = useState<'ticket' | 'invoice'>('ticket');
  const [isPdfExport, setIsPdfExport] = useState(false);
  
  const handleDownloadPDF = async (type: 'ticket' | 'invoice' = viewType) => {
    const element = componentRef.current;
    if (!element) return;
    
    const toastId = toast.loading(`Generating A4 ${type === 'ticket' ? 'Ticket' : 'Invoice'} PDF...`);
    setIsPdfExport(true);
    await new Promise(res => setTimeout(res, 120));
    
    try {
      const dataUrl = await htmlToImage.toPng(element, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: 820,
        style: {
          width: '820px',
          maxWidth: '820px',
          minWidth: '820px',
          margin: '0',
          transform: 'none',
          left: '0',
          top: '0',
          position: 'static',
          boxShadow: 'none',
          borderRadius: '0px',
          border: '1px solid #cbd5e1',
          padding: '24px'
        }
      });
      
      const img = new Image();
      img.src = dataUrl;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 5; // Clean 5mm print margin
      const contentWidth = pageWidth - (margin * 2); // 200mm
      const contentHeight = (img.height * contentWidth) / img.width;
      
      pdf.addImage(dataUrl, 'PNG', margin, margin, contentWidth, Math.min(contentHeight, pageHeight - (margin * 2)), undefined, 'FAST');
      pdf.save(`${type === 'ticket' ? 'Ticket' : 'Invoice'}_${booking?.bookingId}.pdf`);
      
      toast.success(`${type === 'ticket' ? 'Ticket' : 'Invoice'} PDF downloaded successfully!`, { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate PDF', { id: toastId });
    } finally {
      setIsPdfExport(false);
    }
  };

  const hasAutoDownloaded = useRef(false);
  
  useEffect(() => {
    if (!autoDownload || hasAutoDownloaded.current) return;
    
    const runAutoDownload = async () => {
      hasAutoDownloaded.current = true;
      if (autoDownload === 'ticket' || autoDownload === 'both') {
        setViewType('ticket');
        await new Promise(res => setTimeout(res, 500)); // wait for render
        await handleDownloadPDF('ticket');
      }
      
      if (autoDownload === 'invoice' || autoDownload === 'both') {
        setViewType('invoice');
        await new Promise(res => setTimeout(res, 500)); // wait for render
        await handleDownloadPDF('invoice');
      }
      
      if (onAutoDownloadComplete) {
        onAutoDownloadComplete();
      }
    };
    
    runAutoDownload();
  }, [autoDownload, booking, onAutoDownloadComplete]);

  if (!booking) return null;

  const passengers = booking.details?.passengers?.length > 0 
    ? booking.details.passengers 
    : [{ name: booking.user?.name || 'PASSENGER', type: 'Adult' }];
    
  const nexusData = booking.nexusData || booking.details?.nexus_response?._data;
  
  const flight = nexusData?.booking_items?.[0]?.flight;
  const leg = flight?.legs?.[0];
  
  const flightNo = leg ? `${leg.airline} ${leg.flight_number}` : booking.details?.flightNo || `IX-1617`;
  const airline = leg?.airline_name || booking.details?.airline || 'Air India Express';
  const cabinClass = flight?.cabin_class?.toUpperCase() || 'ECONOMY';

  const pnr = nexusData?.booking_reference || booking.details?.pnr || booking.bookingId;
  const displayPnr = pnr ? pnr.toUpperCase() : 'N/A';
  const agentRef = nexusData?.agent_reference || booking.bookingId || 'N/A';
  
  const getAirportCode = (city: string) => city ? city.substring(0, 3).toUpperCase() : 'XXX';
  const flatSegs = Array.isArray(booking.details?.segments) ? booking.details.segments.flat(2).filter(Boolean) : [];
  const firstSeg = flatSegs[0];
  const lastSeg = flatSegs[flatSegs.length - 1];
  const originCode = leg?.origin || booking.details?.fromCode || booking.details?.origin || booking.details?.departureAirportCode || firstSeg?.origin || getAirportCode(booking.details?.from || booking.details?.departureCity);
  const destCode = leg?.destination || booking.details?.toCode || booking.details?.destination || booking.details?.arrivalAirportCode || lastSeg?.destination || getAirportCode(booking.details?.to || booking.details?.arrivalCity);
  const gapiSector = booking.details?.gapi_booking_details?.FlightBookingSecotorDetails?.[0] || booking.details?.gapi_booking_details;

  const rawDepTime = 
    booking.date ||
    booking.details?.departureTime || 
    booking.details?.date || 
    gapiSector?.departuredate || 
    leg?.departure_time || 
    nexusData?.travel_date;

  const rawArrTime = 
    booking.details?.arrivalTime || 
    gapiSector?.arrivaldate || 
    leg?.arrival_time;

  const travelDateObj = rawDepTime ? new Date(rawDepTime) : new Date(booking.createdAt);
  const arrDateObj = rawArrTime ? new Date(rawArrTime) : travelDateObj;

  const dateStr = travelDateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const arrDateStr = arrDateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  
  const depTime = rawDepTime 
    ? new Date(rawDepTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) 
    : '13:00';
    
  const arrTime = rawArrTime 
    ? new Date(rawArrTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) 
    : '15:00';

  const isNonRefundable = Boolean(
    booking.details?.isSeriesFare ||
    booking.details?.refundable === 'Non Refundable' ||
    gapiSector?.refundable === 'Non Refundable' ||
    booking.details?.refundable === false
  );

  const handBaggage = flight?.cabin_baggage || (booking.details as any)?.cabinBaggage || '7kg (1 piece)';
  const checkinBaggage = flight?.checkin_baggage || (booking.details as any)?.checkinBaggage || '15kg (1 piece)';
  
  const issueDate = new Date(booking.createdAt);

  // Normalize segments to support 1D arrays, 2D arrays (GAPI), and nested structures
  const rawSegments = booking.details?.segments || [];
  const flattenedSegments = Array.isArray(rawSegments) ? rawSegments.flat(2).filter(Boolean) : [];
  const normalizedSegments = flattenedSegments.map((s: any) => {
    const airlineName = typeof s.airline === 'object' 
      ? (s.airline?.airlineName || s.airline?.airlineCode || booking.details?.airline || '')
      : (s.airline || booking.details?.airline || '');
    
    const flightNum = typeof s.airline === 'object'
      ? ((s.airline?.airlineCode ? s.airline.airlineCode + '-' : '') + (s.airline?.flightNumber || ''))
      : (s.flightNo || s.flightNumber || booking.details?.flightNo || '');

    const originCode = s.origin?.airport?.airportCode || s.origin?.airportCode || (typeof s.origin === 'string' ? s.origin : booking.details?.from || '');
    const destCode = s.destination?.airport?.airportCode || s.destination?.airportCode || (typeof s.destination === 'string' ? s.destination : booking.details?.to || '');

    const depTimeVal = s.origin?.depTime || s.origin?.departuredate || s.departureTime || booking.details?.departureTime;
    const arrTimeVal = s.destination?.arrTime || s.destination?.arrivaldate || s.arrivalTime || booking.details?.arrivalTime;

    const durationVal = Number(s.duration || booking.details?.duration || 0);

    return {
      airline: airlineName.trim(),
      flightNo: flightNum.trim(),
      origin: originCode,
      destination: destCode,
      departureTime: depTimeVal,
      arrivalTime: arrTimeVal,
      duration: durationVal,
      departureTerminal: s.departureTerminal || s.origin?.terminal || s.origin?.airport?.terminal || '1',
      arrivalTerminal: s.arrivalTerminal || s.destination?.terminal || s.destination?.airport?.terminal || '1'
    };
  }).filter((s: any) => s.origin && s.destination && s.departureTime && !isNaN(new Date(s.departureTime).getTime()));

  return (
    <div className="fixed inset-0 bg-black/70 flex justify-center items-center p-2 sm:py-6 sm:px-4 z-[130] overflow-hidden">
      <div className="bg-white rounded-xl w-full max-w-[900px] flex flex-col max-h-[92vh] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="bg-[#0b1031] text-white flex justify-between items-center px-4 sm:px-6 py-3 sm:py-4 rounded-t-xl shrink-0">
          <h2 className="text-base sm:text-lg font-bold">Print Ticket</h2>
          <button onClick={onClose} className="bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition">
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-2.5 sm:p-4 md:p-6 bg-gray-100 flex justify-center items-start w-full">
          
          {/* Printable Area */}
          <div ref={componentRef} className="bg-white w-full max-w-[840px] shadow-2xl border-2 border-slate-300 rounded-xl p-3 sm:p-6 md:p-8 text-black font-sans box-border relative overflow-hidden">
            <div className="h-2 bg-gradient-to-r from-blue-700 via-indigo-600 to-orange-500 -mx-3 -mt-3 sm:-mx-6 sm:-mt-6 md:-mx-8 md:-mt-8 mb-4 sm:mb-6"></div>
            
            {/* Ticket/Invoice Header with Logo */}
            <div className="flex flex-col items-center justify-center text-center mb-6">
              <img src="/trippechalo-logo-full.png" alt="TrippeChalo India" className="h-10 md:h-12 object-contain mb-2" />
              <h1 className="text-sm md:text-base font-black tracking-widest uppercase text-slate-800 bg-slate-50 border border-slate-200 px-3 py-1 rounded">
                {viewType === 'ticket' ? 'E-Ticket / Reservation Voucher' : 'TAX INVOICE / RECEIPT'}
              </h1>
              <div className="border-b border-gray-200 w-full mt-4"></div>
            </div>

            {viewType === 'invoice' ? (
              <div className="w-full text-black">
                <div className="flex justify-between items-start mb-4 text-[10px] md:text-[13px] gap-2 md:gap-6">
                  <div className="w-1/2">
                    <p className="font-bold text-[14px] md:text-xl mb-4 tracking-widest uppercase text-blue-900">{airline}</p>
                    
                    <div className="flex flex-col space-y-2 md:space-y-4">
                      <div>
                        <p className="text-gray-500 mb-0.5 text-[9px] md:text-[11px] uppercase tracking-wider">Agency Booking ID</p>
                        <p className="font-bold text-gray-900">{agentRef}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 mb-0.5 text-[9px] md:text-[11px] uppercase tracking-wider">Booking Reference</p>
                        <p className="font-bold text-gray-900 text-[12px] md:text-lg">{displayPnr}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 mb-0.5 text-[9px] md:text-[11px] uppercase tracking-wider">Issue Date</p>
                        <p className="font-bold text-gray-900">{issueDate.toLocaleDateString('en-GB')} {issueDate.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="w-1/2 flex flex-col items-end text-right">
                    <div className="mb-4 text-[11px] text-gray-700">
                      <p className="font-bold text-gray-900 mb-1 uppercase text-[12px]">TRIPPECHALO INDIA PRIVATE LIMITED</p>
                      <p>First Floor, D 42, Greater Noida Expressway</p>
                      <p>Sector 108, Noida, Uttar Pradesh - 201304</p>
                      <p className="font-bold mt-1">GSTIN: 09AAMCT8505A1ZB</p>
                      <p>+91 95559 34205</p>
                      <p>trippechaloindia@gmail.com</p>
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-center mb-6">
                  <div className="border border-gray-200 rounded p-2 bg-white shadow-sm inline-block">
                    <Barcode value={displayPnr} width={1.5} height={30} displayValue={false} margin={0} />
                    <div className="text-center text-[11px] mt-1 font-bold tracking-widest uppercase">{displayPnr}</div>
                  </div>
                </div>
      
                <div className="border-t-2 border-gray-200 my-6"></div>
      
                {/* Customer & Booked By */}
                <div className="flex flex-row justify-between text-[11px] mb-6 gap-4">
                  <div className="w-1/2">
                    <p className="text-gray-500 mb-0.5 uppercase tracking-wider">Customer Name</p>
                    <p className="font-bold text-[13px]">{passengers[0]?.name || passengers[0]?.firstName || booking.user?.name}</p>
                  </div>
                  <div className="w-1/2 text-right">
                    <p className="text-gray-500 mb-0.5 uppercase tracking-wider">Booked By</p>
                    <p className="font-bold text-[13px]">{booking.user?.name || 'Agent'}</p>
                  </div>
                </div>

                {/* Flight Table */}
                <div className="border border-black rounded-[4px] overflow-hidden mb-8">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-3 border-b border-black bg-white gap-2">
                    <p className="font-bold text-[13px] uppercase">{originCode}-{destCode} ({dateStr.toUpperCase()})</p>
                    <p className="text-[12px] text-gray-700">{flightNo}</p>
                  </div>
                  <div className="w-full overflow-x-auto">
                    <table className="w-full min-w-[500px] text-left text-[10px] md:text-[11px]">
                      <thead className="bg-white border-b border-gray-200">
                        <tr>
                          <th className="px-3 py-2 font-normal text-gray-600 w-1/3">Passenger Name(s)</th>
                          <th className="px-3 py-2 font-normal text-gray-600 w-1/4">PNR</th>
                          <th className="px-3 py-2 font-normal text-gray-600 w-1/6">Seat No.</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white">
                        {passengers.map((pax: any, i: number) => {
                          const paxConfirmation = booking.details?.nexus_response?._data?.booking_items?.[0]?.confirmations?.find((c: any) => c.pax_id === pax.id || c.pax_id === i);
                          const tktNo = paxConfirmation?.pnr || pax.airlinepnr || pax.pnr || displayPnr;
                          return (
                            <tr key={i} className="border-b border-gray-100 last:border-b-0">
                              <td className="px-3 py-3 font-bold text-[13px] uppercase">{pax.name || pax.firstName + ' ' + pax.lastName}</td>
                              <td className="px-3 py-3 text-gray-600">{tktNo}</td>
                              <td className="px-3 py-3 text-gray-600 font-bold">{booking.details?.seats?.[i] || pax.seat || 'Unassigned'}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Payment Details */}
                <div className="mb-6">
                  <h3 className="text-sm font-bold text-blue-600 mb-2 uppercase">Payment Details</h3>
                  <table className="w-full text-left text-[11px] border border-gray-300">
                    <thead className="bg-gray-100 border-b border-gray-300">
                      <tr>
                        <th className="p-2 text-gray-700">Description</th>
                        <th className="p-2 text-gray-700 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-gray-200">
                        <td className="p-2">Base Fare</td>
                        <td className="p-2 text-right">₹ {(booking.totalAmount * 0.6).toFixed(2)}</td>
                      </tr>
                      <tr className="border-b border-gray-200">
                        <td className="p-2">Taxes and Fees</td>
                        <td className="p-2 text-right">₹ {(booking.totalAmount * 0.4).toFixed(2)}</td>
                      </tr>
                      <tr className="bg-gray-50 font-bold">
                        <td className="p-2 text-lg">Total Gross Fare</td>
                        <td className="p-2 text-right text-lg text-blue-700">₹ {booking.totalAmount.toFixed(2)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="text-[10px] text-gray-500 mt-8 pt-4 border-t border-gray-200 text-center">
                  <p>This is a computer generated invoice and does not require a physical signature.</p>
                </div>
              </div>
            ) : (
              <>
                <div className={`flex flex-wrap justify-between items-start mb-6 leading-relaxed gap-y-6 text-left ${isPdfExport ? 'text-[11px]' : 'text-[10px] md:text-[11px]'}`}>
              {/* Left: Agency Details */}
              <div className={isPdfExport ? 'w-1/3 order-1' : 'w-1/2 md:w-1/3 order-1'}>
                <p className={`font-bold uppercase mb-1 ${isPdfExport ? 'text-[13px]' : 'text-[11px] md:text-[13px]'}`}>TRIPPECHALO INDIA PRIVATE LIMITED</p>
                <p>First Floor, D 42, Greater Noida Expressway</p>
                <p>Sector 108, Noida, Uttar Pradesh - 201304</p>
                <p className="font-bold mt-1">GSTIN: 09AAMCT8505A1ZB</p>
                <p className="mt-1">trippechaloindia@gmail.com</p>
                <p className={`font-bold ${isPdfExport ? 'text-[12px]' : 'text-[11px] md:text-[12px]'}`}>9555934205</p>
              </div>

              {/* Right: Meta & Barcode */}
              <div className={`text-right pl-2 ${isPdfExport ? 'w-1/3 order-3' : 'w-1/2 md:w-1/3 order-2 md:order-3'}`}>
                <p>Agency Booking ID: {!isPdfExport && <br className="md:hidden" />}<span className="font-bold">{agentRef}</span></p>
                <p>Issued On: {!isPdfExport && <br className="md:hidden" />}<span className="font-bold">{issueDate.toLocaleDateString('en-GB')} {issueDate.toLocaleTimeString('en-GB')}</span></p>
              </div>

              {/* Center: Airline & PNR */}
              <div className={`flex flex-col items-center justify-center pt-2 ${isPdfExport ? 'w-1/3 order-2 mt-0 border-none' : 'w-full md:w-1/3 order-3 md:order-2 mt-2 md:mt-0 border-t md:border-t-0 border-gray-200 md:border-none pt-4 md:pt-2'}`}>
                <p className="font-semibold text-gray-800">{airline}</p>
                <div className="text-blue-500 my-1"><Plane size={32} /></div>
                <h1 className={`font-black tracking-wider text-black mt-2 break-all ${isPdfExport ? 'text-3xl' : 'text-2xl md:text-3xl'}`}>{displayPnr}</h1>
                <p className="text-[12px] text-gray-500 mt-1">Booking Reference</p>
              </div>
            </div>

            {/* Content Box */}
            <div className="border-2 border-gray-300 rounded-sm overflow-hidden mb-8 w-full">
              {/* Flight Details */}
              <div>
                <div className="bg-gray-200 px-3 py-1.5 flex flex-wrap justify-between items-center text-[10px] font-bold gap-2">
                  <span className="uppercase">Flight Details</span>
                  <span className="text-[9px] text-gray-700 font-semibold">ALL TIMINGS IN 24HRS & LOCAL AIRPORT TIME</span>
                </div>
                <div className={isPdfExport ? 'w-full overflow-visible' : 'w-full overflow-x-auto'}>
                  <table className={`w-full text-left border-b border-gray-200 ${isPdfExport ? 'text-[11px] table-fixed' : 'min-w-[540px] text-[10px] md:text-[11px]'}`}>
                    <thead className="border-b border-gray-200 bg-white text-[8px] md:text-[11px]">
                      <tr>
                        <th className="p-1 md:p-3 font-normal text-gray-500 w-[20%]">Flight</th>
                        <th className="p-1 md:p-3 font-normal text-gray-500 w-[25%]">Depart</th>
                        <th className="p-1 md:p-3 font-normal text-gray-500 w-[25%]">Arrive</th>
                        <th className="p-1 md:p-3 font-normal text-gray-500 border-l border-gray-200 w-[15%]">Duration/Stops</th>
                        <th className="p-1 md:p-3 font-normal text-gray-500 border-l border-gray-200 w-[15%] text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                    {normalizedSegments && normalizedSegments.length > 0 ? (
                      normalizedSegments.map((segment: any, idx: number) => (
                        <React.Fragment key={idx}>
                          {idx > 0 && (() => {
                            const prevSeg = normalizedSegments[idx - 1];
                            const arr = new Date(prevSeg.arrivalTime).getTime();
                            const dep = new Date(segment.departureTime).getTime();
                            const mins = Math.floor((dep - arr) / 60000);
                            const isReturnFlight = mins > 18 * 60;

                            if (isReturnFlight) {
                              return (
                                <tr>
                                  <td colSpan={5} className="bg-blue-50 text-blue-800 px-4 py-2 text-[10px] md:text-[11px] font-bold text-center border-y border-blue-200">
                                    ✈️ Return Journey: {segment.origin} ➔ {normalizedSegments[normalizedSegments.length - 1]?.destination || segment.destination} | {new Date(segment.departureTime).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                  </td>
                                </tr>
                              );
                            }

                            return (
                              <tr>
                                <td colSpan={5} className="bg-amber-50 text-amber-700 px-3 py-2 text-[10px] font-bold text-center border-y border-amber-200">
                                  Change Plane at {prevSeg.destination} | Layover Time: {Math.floor(mins / 60)}h {mins % 60}m
                                </td>
                              </tr>
                            );
                          })()}
                          <tr>
                            <td className="p-1 md:p-3 align-top">
                              <div className="flex gap-1 md:gap-2 items-start">
                                <div className="text-blue-500 font-bold text-lg md:text-xl leading-none"><Plane size={16} className="md:w-[18px] md:h-[18px]" /></div>
                                <div>
                                  <p className="font-bold whitespace-nowrap">{(() => {
                                    const GAPI_MAP: Record<string, string> = { 'AI': 'Air India', '6E': 'IndiGo', 'SG': 'SpiceJet', 'IX': 'Air India Express', 'UK': 'Vistara', 'QP': 'Akasa Air' };
                                    const airRaw = (segment.airline || '').trim();
                                    const airName = GAPI_MAP[airRaw.toUpperCase()] || airRaw;
                                    const flNo = segment.flightNo || '';
                                    return flNo.startsWith(airName) ? flNo : `${airName} ${flNo}`;
                                  })()}</p>
                                  <p className="font-bold text-[8px] md:text-[11px]">{cabinClass}</p>
                                  <p className="text-gray-600 text-[8px] md:text-[11px] hidden md:block">Aircraft Type-32Y</p>
                                  <p className="text-gray-600 text-[8px] md:text-[11px]">{isNonRefundable ? 'Non-Refundable' : 'Refundable'}</p>
                                </div>
                              </div>
                            </td>
                            <td className="p-1 md:p-3 align-top">
                              <p className="font-bold uppercase text-[9px] md:text-[12px] whitespace-nowrap">{segment.origin} <span className="font-normal text-gray-500 hidden md:inline">({segment.origin})</span></p>
                              <p className="font-bold whitespace-nowrap">{new Date(segment.departureTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</p>
                              <p className="font-normal text-gray-600 whitespace-nowrap text-[8px] md:text-[11px]">{new Date(segment.departureTime).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                              <p className="text-gray-600 text-[8px] md:text-[11px] whitespace-nowrap">Terminal {segment.departureTerminal || '1'}</p>
                            </td>
                            <td className="p-1 md:p-3 align-top">
                              <p className="font-bold uppercase text-[9px] md:text-[12px] whitespace-nowrap">{segment.destination} <span className="font-normal text-gray-500 hidden md:inline">({segment.destination})</span></p>
                              <p className="font-bold whitespace-nowrap">{new Date(segment.arrivalTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</p>
                              <p className="font-normal text-gray-600 whitespace-nowrap text-[8px] md:text-[11px]">{new Date(segment.arrivalTime).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                              <p className="text-gray-600 text-[8px] md:text-[11px] whitespace-nowrap">Terminal {segment.arrivalTerminal || '1'}</p>
                            </td>
                            <td className="p-1 md:p-3 align-top border-l border-gray-200 text-blue-600 font-medium">
                              <p className="whitespace-nowrap">{Math.floor(segment.duration / 60)}h {segment.duration % 60}m</p>
                              <p className="text-gray-500 text-[8px] md:text-[11px] whitespace-nowrap">{segment.stops !== undefined ? (segment.stops === 0 ? 'Non-Stop' : `${segment.stops} Stop(s)`) : 'Non-Stop'}</p>
                            </td>
                            <td className="p-1 md:p-3 align-top border-l border-gray-200 font-medium text-center">
                              <span className="bg-green-100 text-green-700 px-1 py-0.5 md:px-2 md:py-1 rounded text-[8px] md:text-[11px] whitespace-nowrap">{booking.status === 'CONFIRMED' ? 'Confirmed' : booking.status}</span>
                            </td>
                          </tr>
                        </React.Fragment>
                      ))
                    ) : (
                      <tr>
                        <td className="p-1 md:p-3 align-top">
                          <div className="flex gap-1 md:gap-2 items-start">
                            <div className="text-blue-500 font-bold text-lg md:text-xl leading-none"><Plane size={16} className="md:w-[18px] md:h-[18px]" /></div>
                            <div>
                              <p className="font-bold whitespace-nowrap">{airline} {flightNo}</p>
                              <p className="font-bold text-[8px] md:text-[11px]">{cabinClass}</p>
                              <p className="text-gray-600 text-[8px] md:text-[11px] hidden md:block">Aircraft Type-32Y</p>
                              <p className="text-gray-600 text-[8px] md:text-[11px]">{isNonRefundable ? 'Non-Refundable' : 'Refundable'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-1 md:p-3 align-top">
                          <p className="font-bold uppercase text-[9px] md:text-[12px] whitespace-nowrap">{getCityName(originCode) || booking.details?.from || originCode} <span className="font-normal text-gray-500 hidden md:inline">({originCode})</span></p>
                          <p className="font-bold whitespace-nowrap">{depTime}</p>
                          <p className="font-normal text-gray-600 whitespace-nowrap text-[8px] md:text-[11px]">{dateStr}</p>
                          <p className="text-gray-600 text-[8px] md:text-[11px] whitespace-nowrap">{leg?.origin_terminal ? `Terminal ${leg.origin_terminal}` : ''}</p>
                        </td>
                        <td className="p-1 md:p-3 align-top">
                          <p className="font-bold uppercase text-[9px] md:text-[12px] whitespace-nowrap">{getCityName(destCode) || booking.details?.to || destCode} <span className="font-normal text-gray-500 hidden md:inline">({destCode})</span></p>
                          <p className="font-bold whitespace-nowrap">{arrTime}</p>
                          <p className="font-normal text-gray-600 whitespace-nowrap text-[8px] md:text-[11px]">{arrDateStr}</p>
                        </td>
                        <td className="p-1 md:p-3 align-top border-l border-gray-200 text-blue-600 font-medium">
                          <p className="whitespace-nowrap">{flight?.duration ? `${Math.floor(flight.duration / 60)}h ${flight.duration % 60}m` : (booking.details?.duration ? `${Math.floor(booking.details.duration / 60)}h ${booking.details.duration % 60}m` : '02:00')}</p>
                          <p className="text-gray-500 text-[8px] md:text-[11px] whitespace-nowrap">{(leg && flight?.legs?.length > 1) ? `${flight.legs.length - 1} Stop(s)` : (booking.details?.stops > 0 ? `${booking.details.stops} Stop(s)` : 'Non-Stop')}</p>
                        </td>
                        <td className="p-1 md:p-3 align-top border-l border-gray-200 font-medium text-center">
                          <span className="bg-green-100 text-green-700 px-1 py-0.5 md:px-2 md:py-1 rounded text-[8px] md:text-[11px] whitespace-nowrap">{booking.status === 'CONFIRMED' ? 'Confirmed' : booking.status}</span>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Passenger Details */}
            <div className="border-t-2 border-gray-300">
              <div className="bg-gray-200 px-3 py-1.5 flex flex-wrap justify-between items-center text-[10px] font-bold gap-2">
                <span className="uppercase">Passenger Details</span>
                <span className="text-[9px] text-gray-700 font-semibold">( Phone: 9555934205 | Email: trippechaloindia@gmail.com )</span>
              </div>
              <div className={isPdfExport ? 'w-full overflow-visible mt-1' : 'w-full overflow-x-auto mt-1'}>
                <table className={`w-full text-left ${isPdfExport ? 'text-[11px] table-fixed' : 'min-w-[500px] text-[10px] md:text-[11px]'}`}>
                  <thead className="border-b border-gray-200 bg-white text-[8px] md:text-[11px]">
                    <tr>
                      <th className="py-1 px-1 md:py-2 md:px-3 font-normal text-gray-500 w-[20%] border-r border-gray-200">PNR</th>
                      <th className="py-1 px-1 md:py-2 md:px-3 font-normal text-gray-500 w-[50%] border-r border-gray-200">Passenger / Baggage Details</th>
                      <th className="py-1 px-1 md:py-2 md:px-3 font-normal text-gray-500 w-[15%] border-r border-gray-200 text-center">Seat</th>
                      <th className="py-1 px-1 md:py-2 md:px-3 font-normal text-gray-500 w-[15%] text-center">Status</th>
                    </tr>
                  </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {passengers.map((pax: any, i: number) => {
                    const paxConfirmation = booking.details?.nexus_response?._data?.booking_items?.[0]?.confirmations?.find((c: any) => c.pax_id === pax.id || c.pax_id === i);
                    const tktNo = paxConfirmation?.pnr || pax.airlinepnr || pax.pnr || displayPnr;
                    const seatNo = booking.details?.seats?.[i] || pax.seat || 'Unassigned';
                    const paxType = pax.type || pax.passengerType || (pax.name?.toLowerCase().includes('child') ? 'Child' : pax.name?.toLowerCase().includes('infant') ? 'Infant' : 'Adult');
                    const handBaggage = pax.handBaggage || '7kg (1 piece)';
                    const checkinBaggage = pax.checkinBaggage || '15kg (1 piece)';
                    return (
                      <tr key={i}>
                        <td className="py-1 px-1 md:py-3 md:px-3 align-top border-r border-gray-200 overflow-hidden">
                          <p className="mb-1 font-bold whitespace-nowrap">{tktNo}</p>
                        </td>
                        <td className="py-1 px-1 md:py-3 md:px-3 align-top border-r border-gray-200">
                          <p className="font-bold text-[9px] md:text-[12px] uppercase">
                            {(pax.gender === 'Male' ? 'Mr ' : pax.gender === 'Female' ? 'Mrs ' : '')}
                            {pax.name || pax.first_name + ' ' + pax.last_name} 
                            <span className="text-[8px] md:text-[10px] font-normal lowercase ml-1 hidden md:inline"> {paxType}</span>
                          </p>
                          <div className="mt-1 md:mt-1.5 space-y-0.5 text-[8px] md:text-[10px]">
                            <p className="text-gray-700 whitespace-nowrap"><span className="hidden md:inline">Hand Baggage </span><span className="font-bold">Onward:</span> {handBaggage}</p>
                            <p className="text-gray-700 whitespace-nowrap"><span className="hidden md:inline">CheckIn Baggage </span><span className="font-bold">Onward:</span> {checkinBaggage}</p>
                          </div>
                        </td>
                        <td className="py-1 px-1 md:py-3 md:px-3 align-top border-r border-gray-200 font-bold text-gray-800 text-center">
                          {seatNo}
                        </td>
                        <td className="py-1 px-1 md:py-3 md:px-3 align-top font-medium text-center">
                          <span className="bg-green-100 text-green-700 px-1 py-0.5 md:px-2 md:py-1 rounded text-[8px] md:text-[11px] whitespace-nowrap">{booking.status === 'CONFIRMED' ? 'Confirmed' : booking.status}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
            {/* End of Content Box */}
            </div>
            </>
            )}

            <div className="text-[10px] text-gray-500 mt-6 pt-4 border-t border-gray-200 text-center space-y-1">
              <p className="font-bold text-[11px] text-slate-800 mb-1">IMPORTANT INFORMATION</p>
              <p>1. This is an E-Ticket. A boarding pass will be issued after Web Check-in on the airline's website.</p>
              <p>2. Passengers must carry a valid photo ID and this E-Ticket to enter the airport.</p>
              <p>3. Web Check-in usually opens 48 hours prior to the scheduled departure time.</p>
            </div>

            <div className="mt-6 pt-3 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center text-[10px] text-gray-500 gap-2">
              <div className="flex items-center gap-1.5">
                <img src="/trippechalo-logo-full.png" alt="TrippeChalo India" className="h-5 object-contain" />
                <span>© {new Date().getFullYear()} TrippeChalo India Pvt. Ltd.</span>
              </div>
              <span className="font-bold text-blue-600">www.trippechalo.com</span>
            </div>
            
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="bg-gray-100 px-3 md:px-6 py-3 rounded-b-lg flex flex-row justify-end gap-2 shrink-0 print:hidden text-[12px] md:text-[14px]">
          <button 
            onClick={(e) => { e.preventDefault(); setViewType(viewType === 'ticket' ? 'invoice' : 'ticket'); }}
            className="w-1/3 md:w-auto px-2 md:px-6 py-1.5 md:py-2.5 rounded-lg font-medium text-blue-600 bg-white border border-blue-600 hover:bg-blue-50 transition mr-auto"
          >
            {viewType === 'ticket' ? 'View Invoice' : 'View Ticket'}
          </button>
          <button 
            onClick={(e) => { e.preventDefault(); onClose(); }}
            className="w-1/3 md:w-auto px-2 md:px-6 py-1.5 md:py-2.5 rounded-lg font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button 
            onClick={(e) => { e.preventDefault(); handleDownloadPDF(); }}
            className="w-1/3 md:w-auto px-2 md:px-6 py-1.5 md:py-2.5 rounded-lg font-medium text-white bg-blue-600 hover:bg-blue-700 transition flex items-center justify-center gap-1 md:gap-2"
          >
            <Download size={14} className="md:w-[18px] md:h-[18px]" />
            <span className="hidden md:inline">Download {viewType === 'ticket' ? 'Ticket' : 'Invoice'}</span>
            <span className="md:hidden">Download</span>
          </button>
        </div>
      </div>
    </div>
  );
}
