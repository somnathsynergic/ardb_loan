import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Modal,
  Pressable,
  ToastAndroid,
  ActivityIndicator, SafeAreaView
} from "react-native"
import { useContext, useEffect, useState } from "react"
import { COLORS, colors } from "../../Resources/colors"
import CustomHeader from "../../Components/CustomHeader"
import {
  Table,
  TableWrapper,
  Row,
  Rows,
  Col,
} from "react-native-table-component"
import { BluetoothEscposPrinter } from "react-native-bluetooth-escpos-printer"
import InputComponent from "../../Components/InputComponent"
import ButtonComponent from "../../Components/ButtonComponent"
import axios from "axios"
import { AppStore } from "../../Context/AppContext"
import { REACT_APP_BASE_URL } from "../../Config/config"
import mainNavigationRoutes from "../../Routes/NavigationRoutes"
import { StackActions } from "@react-navigation/native"
import { address } from "../../Routes/addresses"
import { logo } from "../../Resources/ImageStrings/logo"
import { gle } from "../../Resources/ImageStrings/gle"
import { glej } from "../../Resources/ImageStrings/glej"
import { Alert } from "react-native"
import CancelButtonComponent from "../../Components/CancelButtonComponent"
// import logoCut from "../../Resources/Images/logo_cut.png"

const LoanAccountPreviewScreen = ({ navigation, route }) => {
  const [receiptNumber, setReceiptNumber] = useState(() => "")
  const [isSaveEnabled, setIsSaveEnabled] = useState(() => false)
  const [isLoading, setLoading] = useState(false)
  var todayDT

  const {
    id,
    userId,
    maximumAmount,
    getTotalDepositAmount,
    totalDepositedAmount,
    todayDateFromServer,
    agentName,
    bankName,
    branchName,
    totalCollection,
    login,
    secAmtType,
    bankId,
    branchCode,
    printOp,
  } = useContext(AppStore)
  const { item, money, ac_info,intt_calc_flag,send_dt,updatedSendDt,calculatedIntt } = route.params

  const [lastTnxDate, setLastTnxDate] = useState(() => "")
  // const [addedMoney, setAddedMoney] = useState(() => 0)
  console.log("########### Preview Screen:", item, money, ac_info, 'calc===',calculatedIntt)
  const tableData = [
    [
      "A/c Type",
      item?.acc_type == "D"
        ? "Daily"
        : item?.acc_type == "R"
          ? "RD"
          : item?.acc_type == "L"
            ? "Loan"
            : "",
    ],
    ["A/c No.", item?.account_number],
    ["Name", item?.cust_name],
    ["Mobile No.", item?.phone_no],
    ["Opening Date", new Date(item?.opening_date).toLocaleDateString("en-GB")],
    [
      "Previous Transaction Date",
      lastTnxDate
        ? new Date(lastTnxDate).toLocaleDateString("en-GB")
        : "No available date",
    ],
    ["Outstanding", ((+item?.current_balance)+(+calculatedIntt.curr_intt_calculated)+(+calculatedIntt.ovd_intt_calculated)+(+calculatedIntt.penal_intt_calculated)) ],
  ]

  const netTotalSectionTableData = [
    ["Tnx. Date", new Date(todayDateFromServer).toLocaleDateString("en-GB")],
    ["Deposit Amt.", money],
    ["Current Balance", item?.current_balance - parseFloat(money)],
  ]

  const resetAction = StackActions.popToTop()

  const getLastTnxDate = async () => {
    const obj = {
      ardb_id: bankId,
      branch_code: branchCode,
      supervisor_code: userId,
      account_number: item?.product_id,
      flag: "L",
    }

    console.log("OOOOOOOOOOOOOOOOOOOOOOOOOOOO", obj)

    await axios
      .post(address.LAST_TNX_DATE, obj, {
        headers: {
          Accept: "application/json",
        },
      })
      .then(res => {
        setLastTnxDate(
          res?.data?.success?.length !== 0
            ? res?.data?.success?.msg[0]?.last_trns_dt?.toString()
            : "",
        )

        // {"status": true, "success": []}
        console.log(
          ">>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>",
          res?.data?.success?.msg[0]?.last_trns_dt,
        )
      })
      .catch(err => {
        console.log("<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<", err)
      })
  }

  useEffect(() => {
    getLastTnxDate()
    console.log('item=======', item)
  }, [])

  const sendCollectedMoney = async () => {
    setLoading(true)
    todayDT = new Date().toISOString()
    const obj = {
      ardb_id: item?.ardb_id,
      branch_code: item?.branch_code,
      supervisor_code: userId,
      ac_info: ac_info,
      transaction_date: todayDT,
      remaining_balance: item?.current_balance - parseFloat(money),
      remaining_demand: item?.current_demand - parseFloat(money),
      tot_recov: parseFloat(money),
      collection_by: id,
      sec_amt_type: secAmtType,
      intt_calc_flag: intt_calc_flag,
      intt_calc_dt:  updatedSendDt || send_dt ,
      curr_intt_calculated: JSON.parse(calculatedIntt)?.curr_intt_calculated || 0,
      ovd_intt_calculated: JSON.parse(calculatedIntt)?.ovd_intt_calculated || 0,
      penal_intt_calculated: JSON.parse(calculatedIntt)?.penal_intt_calculated || 0,
      updated_curr_intt: JSON.parse(calculatedIntt)?.curr_intt_calculated + JSON.parse(ac_info)[0].curr_intt,
      updated_ovd_intt: JSON.parse(calculatedIntt)?.ovd_intt_calculated + JSON.parse(ac_info)[0].ovd_intt,
      updated_penal_intt: JSON.parse(calculatedIntt)?.penal_intt_calculated + JSON.parse(ac_info)[0].penal_intt,
      recov_dt: new Date().toISOString().slice(0, 10),
    }
    console.log("===========", obj)
    await axios
      .post(address.TRANSACTION, obj, {
        headers: {
          Accept: "application/json",
        },
      })
      // .then(res => {
      //   console.log("###### Preview: ", res.data)
      //   // alert(`Receipt No is ${res.data.receipt_no}`)
      //   Alert.alert("Receipt No.", `Receipt No is ${res.data.receipt_no}`, [
      //     {
      //       text: "Okay",
      //       onPress: () => console.log("Receipt generated."),
      //     }
      //   ])
      //   setReceiptNumber(res.data.receipt_no)
      //   setIsSaveEnabled(false)
      //   printReceipt(res.data.receipt_no)
      //   navigation.dispatch(resetAction)
      // })
      .then(res => {
        console.log("result " + res.data.status)
        console.log("result.data " ,res.data)
        if (res.data.status) {
          setLoading(false)

          // console.log("###### Preview: ", res.data)
          // alert(`Receipt No is ${res.data.receipt_no}`)
          Alert.alert("Receipt No.", `Receipt No is ${res.data.receipt_no}`, [
            {
              text: "Okay",
              onPress: () => console.log("Receipt generated."),
            },
          ])
          setReceiptNumber(res.data.receipt_no)
          setIsSaveEnabled(false)
          printReceipt(res.data.receipt_no)
          navigation.dispatch(resetAction)
        } else {

          setLoading(false)
          console.log(result, result.data)
          alert("Data already submitted. Please upload new dataset.")
          ToastAndroid.showWithGravityAndOffset(
            "Data already submitted. Please upload new dataset.",
            ToastAndroid.SHORT,
            ToastAndroid.CENTER,
            25,
            50,
          )
        }
      })
      .catch(err => {
        setLoading(false)
     
        alert(`An error occurred! ${err}`)
        ToastAndroid.showWithGravityAndOffset(
          err,
          ToastAndroid.SHORT,
          ToastAndroid.CENTER,
          25,
          50,
        )
      })
  }

  async function printReceipt(rcptNo) {
    if (printOp == 2) {
      try {
        await BluetoothEscposPrinter.printerAlign(
          BluetoothEscposPrinter.ALIGN.CENTER,
        )
        await BluetoothEscposPrinter.printText(bankName, { align: "center" })
        await BluetoothEscposPrinter.printText("\r\n", {})
        await BluetoothEscposPrinter.printText(branchName, { align: "center" })
        await BluetoothEscposPrinter.printText("\r\n", {})

        await BluetoothEscposPrinter.printText("CUSTOMER RECEIPT", {
          align: "center",
        })

        await BluetoothEscposPrinter.printText("\r", {})

        // await BluetoothEscposPrinter.printPic(logo, { width: 300, align: "center", left: 30 })

        await BluetoothEscposPrinter.printText(
          "-------------------------------",
          {},
        )
        await BluetoothEscposPrinter.printText("\r\n", {})

        await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["RCPT. No. : " + rcptNo],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Acc. No. : " + item?.product_id],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Name: " + item?.cust_name],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Outstanding : " + parseFloat(item?.current_balance+ JSON.parse(calculatedIntt)?.curr_intt_calculated + JSON.parse(calculatedIntt)?.ovd_intt_calculated + JSON.parse(calculatedIntt)?.penal_intt_calculated)],
          {},
        )
         await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Demand : " + parseFloat(item?.current_demand +JSON.parse(calculatedIntt)?.curr_intt_demand_calculated + JSON.parse(calculatedIntt)?.ovd_intt_demand_calculated + JSON.parse(calculatedIntt)?.penal_intt_demand_calculated)],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Deposit Amt. : " + money],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          [
            "Remaining Outstanding : " +
            parseFloat(item?.current_balance+ JSON.parse(calculatedIntt)?.curr_intt_calculated + JSON.parse(calculatedIntt)?.ovd_intt_calculated + JSON.parse(calculatedIntt)?.penal_intt_calculated - parseFloat(money)),
          ],
          {},
        )
         await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          [
            "Remaining Demand : " +
            parseFloat(item?.current_demand +JSON.parse(calculatedIntt)?.curr_intt_demand_calculated + JSON.parse(calculatedIntt)?.ovd_intt_demand_calculated + JSON.parse(calculatedIntt)?.penal_intt_demand_calculated - parseFloat(money)),
          ],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          [
            "Tnx. Datetime: " +
            new Date(todayDT).toLocaleDateString("en-GB") +
            ", " +
            new Date(todayDT).toLocaleTimeString("en-GB"),
          ],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          [
            "PRV TNX DT : " + lastTnxDate
              ? new Date(lastTnxDate)
                .toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "2-digit",
                })
                .toString()
              : "No date.",
          ],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [30],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Collected By (Code) : " + userId],
          {},
        )

        // await BluetoothEscposPrinter.printText("\r\n", {})

        // await BluetoothEscposPrinter.printText("\r\n", {})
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
    } else if (printOp == 3) {
      try {
        await BluetoothEscposPrinter.printerAlign(
          BluetoothEscposPrinter.ALIGN.CENTER,
        )
        await BluetoothEscposPrinter.printText(bankName, { align: "center" })
        await BluetoothEscposPrinter.printText("\r\n", {})
        await BluetoothEscposPrinter.printText(branchName, { align: "center" })
        await BluetoothEscposPrinter.printText("\r\n", {})

        await BluetoothEscposPrinter.printText("CUSTOMER RECEIPT", {
          align: "center",
        })

        await BluetoothEscposPrinter.printText("\r", {})

        // await BluetoothEscposPrinter.printPic(logo, { width: 300, align: "center", left: 30 })

        await BluetoothEscposPrinter.printText(
          "------------------------------------------------",
          {},
        )
        await BluetoothEscposPrinter.printText("\r\n", {})

        await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["RCPT. No. : " + rcptNo],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Acc. No. : " + item?.product_id],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Name: " + item?.cust_name],
          {},
        )

         await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Outstanding : " + parseFloat(item?.current_balance+ JSON.parse(calculatedIntt)?.curr_intt_calculated + JSON.parse(calculatedIntt)?.ovd_intt_calculated + JSON.parse(calculatedIntt)?.penal_intt_calculated)],
          {},
        )
         await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Demand : " + parseFloat(item?.current_demand +JSON.parse(calculatedIntt)?.curr_intt_demand_calculated + JSON.parse(calculatedIntt)?.ovd_intt_demand_calculated + JSON.parse(calculatedIntt)?.penal_intt_demand_calculated)],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Deposit Amt. : " + money],
          {},
        )

       await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          [
            "Remaining Outstanding : " +
            parseFloat(item?.current_balance+ JSON.parse(calculatedIntt)?.curr_intt_calculated + JSON.parse(calculatedIntt)?.ovd_intt_calculated + JSON.parse(calculatedIntt)?.penal_intt_calculated - parseFloat(money)),
          ],
          {},
        )
         await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          [
            "Remaining Demand : " +
            parseFloat(item?.current_demand +JSON.parse(calculatedIntt)?.curr_intt_demand_calculated + JSON.parse(calculatedIntt)?.ovd_intt_demand_calculated + JSON.parse(calculatedIntt)?.penal_intt_demand_calculated - parseFloat(money)),
          ],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          [
            "Tnx. Datetime: " +
            new Date(todayDT).toLocaleDateString("en-GB") +
            ", " +
            new Date(todayDT).toLocaleTimeString("en-GB"),
          ],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          [
            "PRV TNX DT : " + lastTnxDate
              ? new Date(lastTnxDate)
                .toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "2-digit",
                })
                .toString()
              : "No date.",
          ],
          {},
        )

        await BluetoothEscposPrinter.printColumn(
          [48],
          [BluetoothEscposPrinter.ALIGN.LEFT],
          ["Collected By (Code) : " + userId],
          {},
        )

        // await BluetoothEscposPrinter.printText("\r\n", {})

        // await BluetoothEscposPrinter.printText("\r\n", {})
        await BluetoothEscposPrinter.printText(
          "----------------------X----------------------",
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
    } else {
      ToastAndroid.showWithGravityAndOffset(
        "Invalid printer option selected.",
        ToastAndroid.SHORT,
        ToastAndroid.CENTER,
        25,
        50,
      )
    }
  }

  const handleSave = () => {
    getTotalDepositAmount()
    console.log("##$$$$###$$$", maximumAmount, money, totalDepositedAmount)
    console.log("##$$$$+++++###$$$", money + totalDepositedAmount)
    console.log("##$$$$+++++###$$$", typeof money, typeof totalDepositedAmount)
    console.log("##$$$$+++++###$$$", parseFloat(money) + totalDepositedAmount)
    if (!(maximumAmount < parseFloat(money) + totalDepositedAmount)) {
      setIsSaveEnabled(true)
      sendCollectedMoney()
    } else {
      ToastAndroid.showWithGravityAndOffset(
        "Your collection quota has been exceeded.",
        ToastAndroid.SHORT,
        ToastAndroid.CENTER,
        25,
        50,
      )
    }
  }

  // useEffect(() => {
  //   getTotalDepositAmount()
  // }, [])

  // const sendFinalCollectedMoney = () => {
  //   getTotalDepositAmount()

  //   console.log("Total Deposited Amount", totalDepositedAmount)
  // }

  return (
    // <View>
    //   <CustomHeader />
    //   <View
    //     style={{
    //       backgroundColor: COLORS.lightScheme.background,
    //       height: "100%",
    //       padding: 10,
    //     }}>
    //     <ScrollView>
    //       <Text style={styles.info}>Preview</Text>
    //       {/* Table Component */}
    //       <View style={styles.tableConatiner}>
    //         <Table
    //           borderStyle={{
    //             borderWidth: 5,
    //             borderColor: COLORS.lightScheme.primary,
    //           }}
    //           style={{ backgroundColor: COLORS.lightScheme.onTertiary }}>
    //           <Rows data={tableData} textStyle={styles.text} />
    //         </Table>
    //       </View>

    //       {/* <View style={styles.netTotalTableContainer}>
    //           <Table
    //             borderStyle={{ borderWidth: 0, borderColor: COLORS.lightScheme.primary,  }}
    //             style={{ backgroundColor: COLORS.lightScheme.onTertiary }}>
    //             <Rows data={netTotalSectionTableData} textStyle={styles.netTotalText} />
    //           </Table>
    //         </View> */}

    //       <View style={styles.inputContainer}>
    //         <View style={styles.netTotalTableContainer}>
    //           <Table
    //             borderStyle={{
    //               borderWidth: 1,
    //               borderColor: COLORS.lightScheme.primary,
    //             }}
    //             style={{
    //               backgroundColor: COLORS.lightScheme.secondaryContainer,
    //             }}>
    //             <Rows
    //               data={netTotalSectionTableData}
    //               textStyle={styles.netTotalText}
    //             />
    //           </Table>
    //         </View>
    //         {/* Input Field */}
    //         <View style={styles.buttonContainer}>
    //           <CancelButtonComponent
    //             title={"Back"}
    //             customStyle={{
    //               marginTop: 10,
    //               marginRight: 10,
    //               backgroundColor: "white",
    //               colors: "red",
    //               width: "40%",
    //             }}
    //             handleOnpress={() => {
    //               navigation.goBack()
    //             }}
    //           />
    //           <ButtonComponent
    //             title={
    //               !isLoading ? (
    //                 "Save"
    //               ) : (
    //                 <ActivityIndicator color={COLORS.lightScheme.primary} />
    //               )
    //             }
    //             customStyle={{ marginTop: 10, width: "40%" }}
    //             handleOnpress={() => {
    //               handleSave()
    //             }}
    //             disabled={isLoading}
    //           />
    //         </View>
    //       </View>
    //     </ScrollView>
    //   </View>
    // </View>

    // return (
    <SafeAreaView style={styles.container}>
      <CustomHeader />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Professional Header */}
        <Text style={styles.headerTitle}>Payment Preview </Text>

        {/* Account Details Card */}
        <View style={styles.accountCard}>
          <Text style={styles.cardTitle}>Account Information</Text>
          <View style={styles.detailRowLongName}>
            <Text style={styles.detailLabel}>Account Type</Text>
            <Text style={[styles.detailValue, { color: COLORS.lightScheme.primary,fontSize:13 }]}>
              {item?.product_type_name}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Fund Type</Text>
            <Text style={[styles.detailValue, { color: COLORS.lightScheme.primary }]}>{item?.fund_type=='N'?'Borrowed Fund':'Own Fund'}</Text>
          </View>
           <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Account No.</Text>
            <Text style={[styles.detailValue, { color: COLORS.lightScheme.primary }]}>{item?.product_id}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Customer</Text>
            <Text style={[styles.detailValue, { color: COLORS.lightScheme.primary }]}>{item?.cust_name}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Mobile</Text>
            <Text style={[styles.detailValue, { color: COLORS.lightScheme.primary }]}>{item?.phone_no}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Opening Date</Text>
            <Text style={[styles.detailValue, { color: COLORS.lightScheme.primary }]}>
              {new Date(item?.disb_dt).toLocaleDateString("en-GB")}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Last Transaction</Text>
            <Text style={[
              styles.detailValue,
              { color: lastTnxDate ? COLORS.lightScheme.primary : '#999' }
            ]}>
              {lastTnxDate ? new Date(lastTnxDate).toLocaleDateString("en-GB") : "No transactions"}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Demand</Text>
            <Text style={[styles.detailValue, styles.balanceAmount]}>
              ₹{parseFloat(+item?.current_demand + JSON.parse(calculatedIntt)?.curr_intt_demand_calculated + JSON.parse(calculatedIntt)?.ovd_intt_demand_calculated + JSON.parse(calculatedIntt)?.penal_intt_demand_calculated|| 0).toFixed(2)}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Outstanding 


            </Text>
            <Text style={[styles.detailValue, styles.balanceAmount]}>
              {/* ₹{item?.current_balance+calculatedIntt.curr_intt_calculated+calculatedIntt.ovd_intt_calculated+calculatedIntt.penal_intt_calculated} */}
              ₹{parseFloat(item?.current_balance + JSON.parse(calculatedIntt)?.curr_intt_calculated + JSON.parse(calculatedIntt)?.ovd_intt_calculated + JSON.parse(calculatedIntt)?.penal_intt_calculated|| 0).toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Transaction Summary Card */}
        <View style={[styles.accountCard]}>
          <Text style={styles.cardTitle}>Transaction Summary</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Transaction Date</Text>
              <Text style={styles.summaryValue}>
                {new Date(todayDateFromServer).toLocaleDateString("en-GB")}
              </Text>
            </View>
          </View>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Collection Amount</Text>
              <Text style={[styles.summaryValue, styles.depositAmount]}>
                ₹{parseFloat(money || 0).toFixed(2)}
              </Text>
            </View>
          </View>
          <View style={[styles.summaryRow, styles.divider]}>
            <View style={[styles.summaryItem, styles.flex1]}>
              <Text style={[styles.summaryLabel, styles.boldLabel]}>Remaining Demand</Text>
              <Text style={[styles.summaryValue, styles.newBalance]}>
                ₹{parseFloat((+item?.current_demand + JSON.parse(calculatedIntt)?.curr_intt_demand_calculated + JSON.parse(calculatedIntt)?.ovd_intt_demand_calculated + JSON.parse(calculatedIntt)?.penal_intt_demand_calculated) - parseFloat(money || 0)).toFixed(2)}
              </Text>
            </View>
          </View>
          <View style={[styles.summaryRow, styles.divider]}>
            <View style={[styles.summaryItem, styles.flex1]}>
              <Text style={[styles.summaryLabel, styles.boldLabel]}>Remaining Outstanding</Text>
              <Text style={[styles.summaryValue, styles.newBalance]}>
                ₹{parseFloat((item?.current_balance + JSON.parse(calculatedIntt)?.curr_intt_calculated + JSON.parse(calculatedIntt)?.ovd_intt_calculated + JSON.parse(calculatedIntt)?.penal_intt_calculated|| 0) - parseFloat(money || 0)).toFixed(2)}
              </Text>
            </View>
          </View>

        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <CancelButtonComponent
            title="Cancel"
            customStyle={styles.cancelButton}
            handleOnpress={() => navigation.goBack()}
          />
          <ButtonComponent
            // title={isLoading ? "Processing..." : "Confirm & Print"}
            title={isLoading ? "Processing..." : "Confirm"}
            customStyle={styles.confirmButton}
            handleOnpress={handleSave}
            disabled={isLoading}
          />
        </View>
      </ScrollView>

      {/* Loading Overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.lightScheme.primary} />
          <Text style={styles.loadingText}>Processing payment...</Text>
        </View>
      )}
    </SafeAreaView>
  );

  // )
}

export default LoanAccountPreviewScreen

// const styles = StyleSheet.create({
//   text: {
//     margin: 6,
//     color: COLORS.lightScheme.onBackground,
//     fontWeight: "400",
//     fontSize: 18,
//   },
//   netTotalTableContainer: {
//     padding: 10,
//     // backgroundColor: COLORS.lightScheme.primary,
//     borderRadius: 15,
//   },
//   netTotalText: {
//     margin: 6,
//     color: "teal",
//     // fontWeight: 'bold',
//     fontSize: 18,
//   },
//   inputContainer: {
//     marginVertical: 10,
//     padding: 10,
//     backgroundColor: COLORS.lightScheme.secondaryContainer,
//     borderRadius: 5,
//   },
//   info: {
//     color: COLORS.lightScheme.onPrimary,
//     textAlign: "center",
//     fontSize: 22,
//     letterSpacing: 5,
//     backgroundColor: COLORS.lightScheme.primary,
//     borderRadius: 5,
//     marginBottom: 5,
//     paddingVertical: 5,
//     fontWeight: "600",
//     borderBottomLeftRadius: 12,
//     borderBottomRightRadius: 12,
//   },
//   buttonContainer: {
//     marginVertical: 10,
//     // padding: 10,
//     paddingTop: -5,
//     backgroundColor: COLORS.darkScheme.onSecondaryContainer,
//     borderRadius: 5,
//     flexDirection: "row",
//     justifyContent: "space-around",
//   },
//   tableConatiner: {
//     padding: 10,
//     backgroundColor: COLORS.lightScheme.onTertiary,
//     borderRadius: 5,
//   },
// })

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.lightScheme.surfaceVarient,
  },
  scrollView: { flex: 1 },
  content: { padding: 24, paddingBottom: 40 },

  // Header
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.lightScheme.primary,
    textAlign: 'center',
    marginBottom: 32,
    letterSpacing: 3,
  },

  // Account Card
  accountCard: {
    backgroundColor: COLORS.lightScheme.onPrimary,
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.lightScheme.primary,
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    letterSpacing: 2,
    borderBottomColor: COLORS.lightScheme.primary + '20',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailRowLongName:{
 flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap:10,
    borderBottomColor: '#f0f0f0',
    fontWeight:'700'
  },
  detailLabel: {
    fontSize: 16,
    color: COLORS.lightScheme.onBackground + 'AA',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.lightScheme.onBackground,
    textAlign: 'right',
    flex: 1,
  },
  balanceAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.lightScheme.primary,
  },

  // Transaction Card
  transactionCard: {
    backgroundColor: 'linear-gradient(135deg, #f8fff8 0%, #f0f8f0 100%)',
    borderRadius: 20,
    padding: 24,
    marginBottom: 32,
    // borderWidth:1
    elevation: 2,
    shadowColor: '#000',
    // shadowOffset: { width: 0, height: 4 },
    // shadowOpacity: 0.08,
    // shadowRadius: 12,
  },
  elevatedCard: {

    // elevation: 1,
    // shadowColor: '#008181',
    // shadowOffset: { width: 0, height: 6 },
    // shadowOpacity: 0.12,
    // shadowRadius: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    paddingVertical: 12,
  },
  summaryItem: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.lightScheme.onBackground + '99',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.lightScheme.onBackground,
  },
  depositAmount: {
    color: COLORS.lightScheme.secondary,
    fontWeight: '700',
  },
  newBalance: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.lightScheme.primary,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.lightScheme.primary + '30',
    paddingTop: 16,
    marginTop: 12,
  },
  boldLabel: {
    fontWeight: '700',
    fontSize: 16,
  },
  flex1: { flex: 1 },

  // Buttons
  buttonContainer: {
    flexDirection: 'row',
    gap: 16,
    justifyContent: 'center',
  },
  cancelButton: {
    flex: 1,
    borderRadius: 16,
  },
  confirmButton: {
    flex: 1,
    borderRadius: 16,
  },

  // Loading
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.lightScheme.onBackground,
  },
});

