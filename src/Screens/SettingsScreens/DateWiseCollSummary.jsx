import { useContext, useState } from "react"
import {
  PixelRatio,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ToastAndroid,
  Modal,
  ActivityIndicator, SafeAreaView
} from "react-native"
import { BluetoothEscposPrinter } from "react-native-bluetooth-escpos-printer"
import { AppStore } from "../../Context/AppContext"
import CustomHeader from "../../Components/CustomHeader"
import { COLORS, colors } from "../../Resources/colors"
import { Table, Rows, Row } from "react-native-table-component"
import axios from "axios"
import CalendarPicker from "react-native-calendar-picker"
import { address } from "../../Routes/addresses"
import { Dropdown } from "react-native-element-dropdown"

const DateWiseCollSummary = () => {
  const {
    userId,
    bankId,
    branchCode,
    maximumAmount,
    getTotalDepositAmount,
    totalDepositedAmount,
    todayDateFromServer,
    agentName,
    bankName,
    branchName,
    totalCollection,
    login,
    id,
  } = useContext(AppStore)

  const [selectedStartDate, setSelectedStartDate] = useState(() => new Date())
  const [selectedEndDate, setSelectedEndDate] = useState(() => new Date())
  const [accountType, setAccountType] = useState(() => "L")
  const [focusDrop, setFocusDrop] = useState(() => false)

  const [showModal, setShowModal] = useState(() => false)
  const [isDisabled, setIsDisabled] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [dtWiseCollSummaryArray, setDtWiseCollSummaryArray] = useState(() => [])

  const [totalReceipts, setTotalReceipts] = useState(() => 0)

  const [total, setTotal] = useState(() => 0)

  const startDate = selectedStartDate
    ? selectedStartDate.toISOString().slice(0, 10)
    : ""
  const endDate = selectedEndDate
    ? selectedEndDate.toISOString().slice(0, 10)
    : ""
  const renderLabel = () => {
    if (accountType || focusDrop) {
      return (
        <Text style={[styles.label, focusDrop && { color: "blue" }]}>
          Select type
        </Text>
      )
    }
    return null
  }
  const data = [
    // { label: "Daily", value: "D" },
    { label: "Loan", value: "L" },
    // { label: "RD", value: "R" },
  ]

  const onDateChange = (date, type) => {
    if (type === "END_DATE") {
      setSelectedEndDate(date)
      setShowModal(false)
    } else {
      setSelectedStartDate(date)
      setSelectedEndDate(null)
    }
  }

  const tableHead = ["Sl. No.", "Date", "No. of Receipts", "Collected Amt."]
  let tableData = dtWiseCollSummaryArray

  const getReportsDayScroll = async () => {
    setIsLoading(true)
    setIsDisabled(true)

    const obj = {
      ardb_id: bankId,
      branch_code: branchCode,
      supervisor_code: userId,
      from_date: startDate,
      to_date: endDate,
      account_type: accountType,
    }
    let rcpts = 0
    let totalAmount = 0
    await axios
      .post(address.DATE_WISE_COLL_SUMMARY, obj, {
        headers: {
          Accept: "application/json",
        },
      })
      .then(res => {
        setIsLoading(false)
        setIsDisabled(false)

        res.data.success.msg.forEach((item, i) => {
          let rowArr = [
            i + 1,
            new Date(item.transaction_date).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "2-digit",
              year: "2-digit",
            }),
            item.rcpts,
            // item.account_type == "D"
            //   ? "Daily"
            //   : item.account_type == "R"
            //   ? "RD"
            //   : item.account_type == "L"
            //   ? "Loan"
            //   : "",
            // item.account_number,
            // item.account_holder_name,
            item.deposit_amount,
          ]
          rcpts += item.rcpts
          setTotalReceipts(rcpts)
          totalAmount += item.deposit_amount
          setTotal(totalAmount)
          console.log("ITEMMM TABLEEE=====", rowArr)
          tableData.push(...[rowArr])
        })
        if (tableData.length == 0) {
          ToastAndroid.showWithGravityAndOffset(
            "No data found!",
            ToastAndroid.SHORT,
            ToastAndroid.CENTER,
            25,
            50,
          )
        }
        // setTotalAmount(totalAmount)
        console.log("++++++ TABLE DATA ++++++++", tableData)
        setDtWiseCollSummaryArray(tableData)
      })
      .catch(err => {
        setIsLoading(false)
        setIsDisabled(false)

        ToastAndroid.showWithGravityAndOffset(
          "Error occurred in the server",
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
          25,
          50,
        )
        console.log(err)
      })
  }

  const handleSubmit = () => {
    tableData = []
    getReportsDayScroll()
  }

  console.log("<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<", tableData)

  async function printReceipt() {
    try {
      // await BluetoothEscposPrinter.printerAlign(
      //   BluetoothEscposPrinter.ALIGN.CENTER,
      // )
      await BluetoothEscposPrinter.printText(bankName, { align: "center" })
      await BluetoothEscposPrinter.printText("\r\n", {})
      await BluetoothEscposPrinter.printText(branchName, { align: "center" })
      await BluetoothEscposPrinter.printText("\r\n", {})

      await BluetoothEscposPrinter.printColumn(
        [10, 2, 18],
        [
          BluetoothEscposPrinter.ALIGN.LEFT,
          BluetoothEscposPrinter.ALIGN.CENTER,
          BluetoothEscposPrinter.ALIGN.RIGHT,
        ],
        [
          "Date",
          ":",
          new Date()
            .toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "2-digit",
              year: "2-digit",
            })
            .toString(),
        ],
        {},
      )

      await BluetoothEscposPrinter.printText(
        "-------------------------------\n",
        {},
      )

      await BluetoothEscposPrinter.printText("SUMMARY REPORT", {
        align: "center",
      })

      await BluetoothEscposPrinter.printText("\r", {})

      // await BluetoothEscposPrinter.printPic(logo, { width: 300, align: "center", left: 30 })

      await BluetoothEscposPrinter.printText(
        "-------------------------------",
        {},
      )
      await BluetoothEscposPrinter.printText("\r\n", {})

      let columnWidthsHeader = [10, 6, 10]
      await BluetoothEscposPrinter.printColumn(
        columnWidthsHeader,
        [
          BluetoothEscposPrinter.ALIGN.LEFT,
          BluetoothEscposPrinter.ALIGN.CENTER,
          BluetoothEscposPrinter.ALIGN.RIGHT,
        ],
        ["Date", "Rcpts", "Coll Amt"],
        {},
      )

      let columnWidthsBody = [30]
      dtWiseCollSummaryArray.forEach(async item => {
        let newItems = [...item]
        newItems.shift()
        let items = newItems.join("      ")
        console.log("++==++ PRINTED ITEM", items)
        await BluetoothEscposPrinter.printColumn(
          columnWidthsBody,
          [BluetoothEscposPrinter.ALIGN.CENTER],
          [items.toString()],
          {},
        )
      })

      await BluetoothEscposPrinter.printText(
        "-------------------------------\n",
        {},
      )
      await BluetoothEscposPrinter.printText(
        "Total Receipts: " + totalReceipts + "\n",
        { align: "center" },
      )
      await BluetoothEscposPrinter.printText("Total Amount: " + total + "\n", {
        align: "center",
      })
      await BluetoothEscposPrinter.printText(
        "---------------X---------------",
        {},
      )

      await BluetoothEscposPrinter.printText("\r\n\r\n\r\n", {})
    } catch (e) {
      console.log(e.message || "ERROR")
      // ToastAndroid.showWithGravityAndOffset(
      //   "Printer not connected.",
      //   ToastAndroid.SHORT,
      //   ToastAndroid.CENTER,
      //   25,
      //   50,
      // )
    }
  }

  return (
    // <View style={{ flex: 1 }}>
    //   <CustomHeader />
    //   <View
    //     style={{
    //       flex: 4,
    //       padding: 10,
    //       backgroundColor: COLORS.lightScheme.background,
    //       margin: 20,
    //       borderRadius: 10,
    //     }}>
    //     <Text style={styles.todayCollection}>Date Wise Collection Summary</Text>
    //     <View style={styles.dateWrapper}>
    //       <TouchableOpacity
    //         onPress={() => setShowModal(true)}
    //         style={{
    //           justifyContent: "space-around",
    //           flexDirection: "row",
    //           backgroundColor: "white",
    //           borderColor: COLORS.lightScheme.primary,
    //           borderWidth: 1,
    //           padding: 10,
    //           margin: 10,
    //           borderRadius: 10,
    //           height: 40,
    //           width: "100%",
    //         }}>
    //         {/* <Text>Show Calendar</Text> */}
    //         <Text
    //           style={{
    //             fontSize: 15,
    //             fontWeight: 500,
    //             color: COLORS.lightScheme.primary,
    //             fontWeight: "bold",
    //           }}>
    //           From: {new Date(startDate).toLocaleDateString("en-GB")}
    //         </Text>
    //         <Text
    //           style={{
    //             fontSize: 15,
    //             fontWeight: 500,
    //             color: COLORS.lightScheme.primary,
    //             fontWeight: "bold",
    //           }}>
    //           To: {new Date(endDate).toLocaleDateString("en-GB")}
    //         </Text>
    //       </TouchableOpacity>
    //       <Modal visible={showModal} animationType="fade">
    //         <View
    //           style={{
    //             flex: 1,
    //             backgroundColor: COLORS.lightScheme.onPrimary,
    //             margin: 20,
    //           }}>
    //           <CalendarPicker
    //             width={350}
    //             height={350}
    //             startFromMonday={true}
    //             allowRangeSelection={true}
    //             todayBackgroundColor="tomato"
    //             selectedDayColor="dodgerblue"
    //             selectedDayTextColor="#FFFFFF"
    //             onDateChange={onDateChange}
    //           />
    //         </View>
    //       </Modal>
    //     </View>
    //     {/* <View style={{justifyContent: "space-around", flexDirection: "row", backgroundColor: "coral", padding: 10, margin: 10, borderRadius: 10}}>
    //         <Text style={{ fontSize: 15, fontWeight: 500, color: COLORS.lightScheme.onPrimary, fontWeight: "bold" }}>From: {startDate}</Text>
    //         <Text style={{ fontSize: 15, fontWeight: 500, color: COLORS.lightScheme.onPrimary, fontWeight: "bold" }}>To: {endDate}</Text>
    //       </View> */}
    //     <View style={styles.dropdownContainer}>
    //       {renderLabel()}
    //       <Dropdown
    //         style={[styles.dropdown, focusDrop && { borderColor: "blue" }]}
    //         placeholderStyle={styles.placeholderStyle}
    //         selectedTextStyle={styles.selectedTextStyle}
    //         inputSearchStyle={styles.inputSearchStyle}
    //         iconStyle={styles.iconStyle}
    //         data={data}
    //         search
    //         maxHeight={300}
    //         labelField="label"
    //         valueField="value"
    //         placeholder={!focusDrop ? "Select type" : "..."}
    //         searchPlaceholder="Search..."
    //         value={accountType}
    //         onFocus={() => setFocusDrop(true)}
    //         onBlur={() => setFocusDrop(false)}
    //         onChange={item => {
    //           setIsDisabled(false)

    //           setAccountType(item.value)
    //           setFocusDrop(false)
    //         }}
    //         // renderLeftIcon={() => (
    //         //   <AntDesign
    //         //     style={styles.icon}
    //         //     color={isFocus ? 'blue' : 'black'}
    //         //     name="Safety"
    //         //     size={20}
    //         //   />
    //         // )}
    //       />
    //     </View>
    //     <View>
    //       <TouchableOpacity
    //         disabled={isDisabled || isLoading}
    //         onPress={() => handleSubmit()}
    //         style={isDisabled ? styles.disabledContainer : styles.dateButton}>
    //         {isLoading ? (
    //           <ActivityIndicator
    //             color={COLORS.lightScheme.primary}
    //             size={"large"}></ActivityIndicator>
    //         ) : (
    //           <Text style={styles.btnlabel}>SUBMIT</Text>
    //         )}
    //       </TouchableOpacity>
    //     </View>
    //     <ScrollView>
    //       {tableData.length != 0 && (
    //         <Table
    //           borderStyle={{
    //             borderWidth: 2,
    //             borderColor: COLORS.lightScheme.secondary,
    //             borderRadius: 10,
    //           }}
    //           style={{ backgroundColor: COLORS.lightScheme.background }}>
    //           <Row data={tableHead} textStyle={styles.head} />
    //           <Rows data={tableData} textStyle={styles.text} />
    //         </Table>
    //       )}
    //     </ScrollView>
    //     <View>
    //       <Text style={styles.footerText}>Total Receipts: {totalReceipts}</Text>
    //       <Text style={styles.footerText}>Total Amount: {total}/-</Text>
    //     </View>
    //     <View>
    //       <TouchableOpacity
    //         disabled={tableData.length == 0}
    //         onPress={() => printReceipt()}
    //         style={
    //           tableData.length != 0
    //             ? styles.dateButton
    //             : styles.disabledContainer
    //         }>
    //         <Text style={styles.btnlabel}>PRINT</Text>
    //       </TouchableOpacity>
    //     </View>
    //   </View>
    // </View>
    // return (
  <SafeAreaView style={styles.container}>
    <CustomHeader />
    <ScrollView 
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Report Header */}
      <View style={styles.header}>
        <Text style={styles.reportTitle}>Collection Summary</Text>
        
        {/* Compact Date Range Picker */}
        <TouchableOpacity
          onPress={() => setShowModal(true)}
          style={styles.datePickerCard}
          activeOpacity={0.9}
        >
          <View style={styles.dateRow}>
            <View style={styles.dateItem}>
              <Text style={styles.dateLabel}>From</Text>
              <Text style={styles.dateValue}>
                {new Date(startDate).toLocaleDateString("en-GB")}
              </Text>
            </View>
            <View style={styles.dateDivider} />
            <View style={styles.dateItem}>
              <Text style={styles.dateLabel}>To</Text>
              <Text style={styles.dateValue}>
                {new Date(endDate).toLocaleDateString("en-GB")}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Account Type Dropdown */}
        <View style={styles.dropdownContainer}>
          {renderLabel()}
          <Dropdown
            style={[styles.dropdown, focusDrop && styles.dropdownFocused]}
            placeholderStyle={styles.placeholderStyle}
            selectedTextStyle={styles.selectedTextStyle}
            inputSearchStyle={styles.inputSearchStyle}
            iconStyle={styles.iconStyle}
            data={data}
            search
            maxHeight={300}
            labelField="label"
            valueField="value"
            placeholder={!focusDrop ? "Select account type" : "..."}
            searchPlaceholder="Search type..."
            value={accountType}
            onFocus={() => setFocusDrop(true)}
            onBlur={() => setFocusDrop(false)}
            onChange={item => {
              setIsDisabled(false)
              setAccountType(item.value)
              setFocusDrop(false)
            }}
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          disabled={isDisabled || isLoading}
          onPress={handleSubmit}
          style={[
            styles.submitButton,
            (isDisabled || isLoading) && styles.submitButtonDisabled
          ]}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.submitButtonText}>Generate Report</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Results Section */}
      {tableData.length > 0 && (
        <View style={styles.resultsCard}>
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>{tableData.length} Records</Text>
            <TouchableOpacity
              disabled={tableData.length === 0}
              onPress={printReceipt}
              style={[
                styles.printButton,
                tableData.length === 0 && styles.printButtonDisabled
              ]}
            >
              <Text style={styles.printButtonText}>🖨️ Print</Text>
            </TouchableOpacity>
          </View>

          {/* Table */}
          <Table
            borderStyle={{
              borderWidth: 1,
              borderColor: COLORS.lightScheme.primary + '20',
              borderRadius: 16,
            }}
            style={styles.reportTable}
          >
            <Row data={tableHead} textStyle={styles.tableHead} />
            <Rows data={tableData} textStyle={styles.tableRow} />
          </Table>

          {/* Summary Footer */}
          <View style={styles.summaryFooter}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total Receipts</Text>
              <Text style={styles.summaryValue}>{totalReceipts}</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total Amount</Text>
              <Text style={styles.summaryValue}>₹{total}/-</Text>
            </View>
          </View>
        </View>
      )}

      {/* Calendar Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.calendarCard}>
            <CalendarPicker
              width={350}
              height={400}
              startFromMonday={true}
              allowRangeSelection={true}
              todayBackgroundColor={COLORS.lightScheme.primary + '20'}
              selectedDayColor={COLORS.lightScheme.primary}
              selectedDayTextColor="#fff"
              onDateChange={onDateChange}
            />
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => setShowModal(false)}
            >
              <Text style={styles.modalCloseText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  </SafeAreaView>
);

  // )
}

export default DateWiseCollSummary

// const styles = StyleSheet.create({
//   dateWrapper: {
//     flex: 1,
//     justifyContent: "space-evenly",
//     alignItems: "center",
//     flexDirection: "row",
//     margin: 20,
//   },
//   btnlabel: {
//     color: "white",
//     fontWeight: "bold",
//   },
//   dateButton: {
//     width: "40%",
//     height: 40,
//     borderWidth: 2,
//     borderColor: COLORS.lightScheme.primary,
//     backgroundColor: COLORS.lightScheme.primary,
//     margin: 15,
//     borderRadius: 30,
//     alignSelf: "center",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   text: {
//     margin: 6,
//     color: COLORS.lightScheme.onBackground,
//     fontWeight: "400",
//     fontSize: 10,
//   },
//   head: {
//     margin: 6,
//     color: COLORS.lightScheme.onBackground,
//     fontWeight: "900",
//     fontSize: 10,
//   },
//   todayCollection: {
//     backgroundColor: COLORS.lightScheme.primary,
//     color: COLORS.lightScheme.onPrimary,
//     fontWeight: "600",
//     textAlign: "center",
//     fontSize: PixelRatio.roundToNearestPixel(22),
//     padding: PixelRatio.roundToNearestPixel(5),
//     marginBottom: 10,
//     borderBottomLeftRadius: 10,
//     borderBottomRightRadius: 10,
//   },
//   dropdownContainer: {
//     backgroundColor: "white",
//     padding: 16,
//   },
//   dropdown: {
//     height: 50,
//     borderColor: "gray",
//     borderWidth: 0.5,
//     borderRadius: 8,
//     paddingHorizontal: 8,
//   },
//   icon: {
//     marginRight: 5,
//   },
//   footerText: {
//     fontSize: 15,
//     fontWeight: "600",
//   },
//   disabledContainer: {
//     width: "40%",
//     height: 40,
//     borderWidth: 2,
//     borderColor: "lightgray",
//     backgroundColor: "lightgray",
//     margin: 15,
//     borderRadius: 30,
//     alignSelf: "center",
//     justifyContent: "center",
//     alignItems: "center",
//   },
// })

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.lightScheme.surfaceVarient },
  content: { padding: 24, paddingBottom: 40 },

  // Header
  header: { marginBottom: 32 },
  reportTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.lightScheme.primary,
    textAlign: 'center',
    marginBottom: 24,
    letterSpacing: -0.4,
  },

  // Date Picker
  datePickerCard: {
    backgroundColor: COLORS.lightScheme.onPrimary,
    borderRadius: 20,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    marginBottom: 20,
  },
  dateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateItem: { flex: 0.48, alignItems: 'center' },
  dateLabel: { fontSize: 14, color: COLORS.lightScheme.onBackground + 'AA', marginBottom: 4 },
  dateValue: { fontSize: 16, fontWeight: '700', color: COLORS.lightScheme.primary },
  dateDivider: { width: 1, height: 32, backgroundColor: COLORS.lightScheme.primary + '30' },

  // Dropdown
  dropdownContainer: { marginBottom: 20 },
  dropdown: {
    backgroundColor: COLORS.lightScheme.onPrimary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.lightScheme.primary + '30',
    padding: 16,
    elevation: 2,
  },
  dropdownFocused: {
    borderColor: COLORS.lightScheme.primary,
    elevation: 2,
  },
  placeholderStyle: { fontSize: 16, color: COLORS.lightScheme.onBackground + 'AA' },
  selectedTextStyle: { fontSize: 16, fontWeight: '600', color: COLORS.lightScheme.primary },
  inputSearchStyle: { fontSize: 16, padding: 12 },
  iconStyle: { width: 20, height: 20 },

  // Submit Button
  submitButton: {
    backgroundColor: COLORS.lightScheme.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: { backgroundColor: COLORS.lightScheme.primary + '60' },
  submitButtonText: { color: 'white', fontSize: 16, fontWeight: '700' },

  // Results
  resultsCard: {
    backgroundColor: COLORS.lightScheme.onPrimary,
    borderRadius: 24,
    padding: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
  },
  resultsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  resultsTitle: { fontSize: 16, fontWeight: '700', color: COLORS.lightScheme.primary },
  printButton: { backgroundColor: COLORS.lightScheme.primary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  printButtonDisabled: { backgroundColor: COLORS.lightScheme.primary + '50' },
  printButtonText: { color: 'white', fontSize: 14, fontWeight: '600' },

  // Table
  reportTable: { backgroundColor: 'transparent', borderRadius: 16, overflow: 'hidden', marginBottom: 20 },
  tableHead: { fontSize: 14, fontWeight: '800', color: COLORS.lightScheme.primary, textAlign: 'center', backgroundColor: COLORS.lightScheme.primary + '10' },
  tableRow: {  fontSize: 12,
    fontWeight: '600',
    padding:10,
    textAlign: 'center',
    color: COLORS.lightScheme.onBackground, },

  // Summary Footer
  summaryFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 12, backgroundColor: COLORS.lightScheme.primary + '05', borderRadius: 12 },
  summaryItem: { flex: 0.48, alignItems: 'center' },
  summaryLabel: { fontSize: 14, color: COLORS.lightScheme.primary + 'AA', marginBottom: 4 },
  summaryValue: { fontSize: 18, fontWeight: '800', color: COLORS.lightScheme.primary },
  summaryDivider: { width: 1, height: 32, backgroundColor: COLORS.lightScheme.primary + '30' },

  // Modal (same as previous)
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  calendarCard: { backgroundColor: COLORS.lightScheme.onPrimary, borderRadius: 24, padding: 24, elevation: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.25, shadowRadius: 24, maxWidth: '90%' },
  modalClose: { backgroundColor: COLORS.lightScheme.primary, paddingVertical: 12, borderRadius: 12, marginTop: 16, alignItems: 'center' },
  modalCloseText: { color: 'white', fontSize: 16, fontWeight: '700' },
});

